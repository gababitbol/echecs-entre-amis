// Les 7 parcours clés (PROMPT-UI-UX.md §4.2), en vrais tests automatiques.
// Lancer le site (serveur sur 3001 avec client/dist), puis, depuis audit/tools :
//   npm test                      (BASE=http://localhost:3001 par défaut)
//   BASE=https://… npm test       (sur un autre site)
import { test, before, after } from "node:test"
import assert from "node:assert/strict"
import { chromium } from "playwright"

const BASE = (process.env.BASE || "http://localhost:3001").replace(/\/$/, "")
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: "dark" }
let browser

before(async () => { browser = await chromium.launch({ channel: "chrome" }) })
let host = null // le créateur de la salle reste là pendant P4
after(async () => { await host?.close(); await browser?.close() })

// Nouveau visiteur (rien en mémoire), avec éventuellement des réglages posés avant le chargement.
async function visitor(storage = {}) {
  const ctx = await browser.newContext(PHONE)
  await ctx.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)) }, storage)
  return { ctx, page: await ctx.newPage() }
}
const today = () => new Date().toLocaleDateString("sv-SE")
const CLUB = { abonnement: { id: "club", cycle: "mois", since: today(), test: true } }

// La vidéo de la diapo n° i joue-t-elle vraiment ?
const playing = (page, i) => page.waitForFunction((i) => [...document.querySelectorAll("video.feed-video.on")]
  .some((v) => v.style.top === `${i * 100}%` && !v.paused && v.currentTime > 0.3), i, { timeout: 15000 })

test("P1 · arriver sur le site → la 1re vidéo joue (< 3 s)", { timeout: 30000 }, async () => {
  const { ctx, page } = await visitor()
  const t = Date.now()
  await page.goto(BASE + "/")
  await playing(page, 0)
  const ms = Date.now() - t
  await ctx.close()
  assert.ok(ms < 3000, `la 1re vidéo a mis ${ms} ms`)
})

test("P2 · regarder 3 vidéos d'affilée (aucun écran noir)", { timeout: 60000 }, async () => {
  const { ctx, page } = await visitor({ swiped: 1 })
  await page.goto(BASE + "/")
  for (let i = 0; i < 3; i++) {
    if (i > 0) await page.evaluate((i) => { const f = document.querySelector(".feed"); f.scrollTo({ top: i * f.clientHeight }) }, i)
    await playing(page, i)
    // pas d'écran noir : l'affiche est là tant que la vidéo n'est pas prête
    assert.ok(await page.$(".feed-poster"), `pas d'affiche sur la vidéo ${i + 1}`)
  }
  await ctx.close()
})

let roomUrl = null
test("P3 · créer une salle → lien WhatsApp prêt (2 taps : carte puis « Créer la salle », < 10 s)", { timeout: 90000 }, async () => {
  const { ctx, page } = await visitor()
  await page.goto(BASE + "/jouer")
  const t = Date.now()
  await page.click("button.play-big.ami")
  // la fenêtre du bas monte, options déjà remplies : on crée sans rien toucher
  await page.click("button.create-btn")
  const wa = await page.waitForSelector("a.whatsapp", { timeout: 70000 })
  const ms = Date.now() - t
  assert.match(await wa.getAttribute("href"), /^https:\/\/wa\.me\//)
  roomUrl = page.url()
  host = ctx // la salle reste ouverte pendant P4
  assert.ok(ms < 10000, `création en ${ms} ms (serveur endormi ?)`)
})

test("P4 · recevoir le lien → être dans la partie (< 5 s)", { timeout: 30000 }, async () => {
  assert.ok(roomUrl, "P3 n'a pas créé de salle")
  const { ctx, page } = await visitor()
  const t = Date.now()
  await page.goto(roomUrl)
  await page.waitForFunction(() => document.querySelectorAll("[data-square]").length === 64, null, { timeout: 10000 })
  const ms = Date.now() - t
  await ctx.close()
  assert.ok(ms < 5000, `entrée dans la partie en ${ms} ms`)
})

test("P5 · jouer contre le Fou au toucher (aucun coup raté)", { timeout: 60000 }, async () => {
  const { ctx, page } = await visitor()
  await page.goto(BASE + "/robot")
  await page.getByRole("radio", { name: /Blancs/ }).click()
  await page.click(".robot-go")
  await page.waitForSelector('[data-square="e2"] [data-piece]')
  await page.tap('[data-square="e2"]')
  await page.tap('[data-square="e4"]')
  await page.waitForSelector('[data-square="e4"] [data-piece]', { timeout: 3000 })
  // le Fou répond. Au niveau 1, il joue souvent un coup au hasard : un cavalier aussi bien qu'un pion.
  // On attend donc que N'IMPORTE QUELLE pièce noire quitte les rangées 7-8 (avant : seulement un pion → test instable).
  await page.waitForFunction(() => document.querySelectorAll('[data-square$="7"] [data-piece], [data-square$="8"] [data-piece]').length < 16, null, { timeout: 15000 })
  await page.tap('[data-square="g1"]')
  await page.tap('[data-square="f3"]')
  await page.waitForSelector('[data-square="f3"] [data-piece]', { timeout: 3000 })
  await ctx.close()
})

test("P6 · faire une leçon : vidéo → « À toi de jouer » → reprise (< 2 min)", { timeout: 120000 }, async () => {
  const { ctx, page } = await visitor(CLUB)
  const t = Date.now()
  await page.goto(BASE + "/ecole/mat-du-berger")
  await page.click(".vc-tap")
  await page.waitForFunction(() => { const v = document.querySelector(".motion-video video"); return v && !v.paused && v.currentTime > 0.2 })
  // le lecteur maison seulement : jamais de contrôles natifs
  assert.equal(await page.$eval(".motion-video video", (v) => v.controls), false)
  await page.click(".vc-mark")
  await page.waitForSelector(".quiz-overlay", { timeout: 15000 })
  await page.getByRole("button", { name: /Montre-moi/ }).click()
  await page.locator(".quiz-overlay .btn.primary").click()
  await page.waitForFunction(() => { const v = document.querySelector(".motion-video video"); return !document.querySelector(".quiz-overlay") && !v.paused })
  await ctx.close()
  assert.ok(Date.now() - t < 120000)
})

test("P7 · mur payant → comprendre les offres (< 15 s)", { timeout: 30000 }, async () => {
  const { ctx, page } = await visitor({ firstDay: "2026-01-01", freeViews: { day: today(), ids: ["a", "b"] } })
  const t = Date.now()
  await page.goto(BASE + "/")
  await page.waitForSelector(".paywall")
  assert.ok(await page.getByRole("button", { name: "Revenir demain gratuitement" }).isVisible())
  assert.ok(await page.$(".feed-poster.locked, .feed-video.locked"), "la vidéo n'est pas floutée")
  await page.click(".paywall-cta")
  await page.waitForURL(/\/club/)
  await page.waitForSelector(".offre-carte.star") // la page Tarifs se charge à la demande
  // le mur des vidéos ouvre directement la formule la moins chère qui les débloque : Élève
  assert.equal(await page.getByRole("tab", { selected: true }).textContent(), "Élève")
  assert.equal(await page.getByRole("tab", { name: /Club/ }).textContent(), "ClubLe plus choisi")
  // swiper la carte change la formule du sélecteur
  await page.evaluate(() => { const r = document.querySelector(".offre-rail"); r.scrollTo({ left: r.clientWidth * 2 }) })
  await page.waitForFunction(() => document.querySelector('[role="tab"][aria-selected="true"]')?.textContent.startsWith("Maître"))
  await page.getByRole("button", { name: "Comparer toutes les formules" }).click()
  await page.waitForSelector("table.cmp3")
  const ms = Date.now() - t
  await ctx.close()
  assert.ok(ms < 15000, `offres comprises en ${ms} ms`)
})
