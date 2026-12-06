// Droits d'abonnement qu'on ne doit pas pouvoir contourner (remarques Codex REV-004 à REV-007).
// Tout passe par peutAcceder() ; ici on vérifie l'écran, comme un vrai visiteur en Gratuit.
import { test, before, after } from "node:test"
import assert from "node:assert/strict"
import { chromium } from "playwright"

const BASE = (process.env.BASE || "http://localhost:3001").replace(/\/$/, "")
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: "dark" }
const IDS = ["mat-du-berger", "mat-de-l-idiot", "mat-de-legal", "fried-liver", "piege-de-blackburne", "arche-de-noe", "canne-a-peche", "chasse-au-roi", "defense-damiano", "fischer-fine"]
const earned = { wins: 3, fails: 0, next: "2099-01-01" }
let browser

before(async () => { browser = await chromium.launch({ channel: "chrome" }) })
after(async () => { await browser?.close() })

async function visitor(storage = {}) {
  const ctx = await browser.newContext(PHONE)
  await ctx.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)) }, storage)
  return { ctx, page: await ctx.newPage() }
}

test("Carnet · en Gratuit, la 4e carte (gagnée pendant un abonnement) est visible mais verrouillée", { timeout: 30000 }, async () => {
  const book = Object.fromEntries(IDS.slice(0, 4).map((id) => [id, { ...earned, next: "2000-01-01" }]))
  const { ctx, page } = await visitor({ trapBook: book })
  await page.goto(BASE + "/carnet")
  await page.waitForSelector(".card")
  assert.equal(await page.locator(".card.paid").count(), 1, "une seule carte verrouillée attendue")
  // la révision de la carte verrouillée montre le mur payant, pas l'échiquier
  await page.goto(BASE + `/carnet/${IDS[3]}`)
  await page.waitForSelector(".paywall")
  assert.equal(await page.locator("[data-square]").count(), 0)
  // les 3 premières restent révisables
  await page.goto(BASE + `/carnet/${IDS[0]}`)
  await page.waitForSelector("[data-square]")
  await ctx.close()
})

test("Carnet · en Gratuit avec 3 cartes, la leçon du jour n'ajoute pas de 4e carte (mur payant)", { timeout: 60000 }, async () => {
  const { ctx, page } = await visitor()
  // trouver la leçon du jour : une leçon verrouillée propose « Voir la leçon du jour »
  await page.goto(BASE + "/ecole/fischer-fine")
  await page.getByRole("button", { name: "Voir la leçon du jour" }).click()
  await page.waitForSelector(".motion-video video")
  const daily = page.url().split("/").pop()
  const three = IDS.filter((id) => id !== daily).slice(0, 3)
  await page.evaluate((b) => localStorage.setItem("trapBook", JSON.stringify(b)), Object.fromEntries(three.map((id) => [id, { wins: 3, fails: 0, next: "2099-01-01" }])))
  await page.reload()
  await page.click(".vc-tap")
  await page.click(".vc-mark")
  await page.waitForSelector(".quiz-overlay")
  await page.getByRole("button", { name: /Montre-moi/ }).click()
  await page.waitForSelector(".quiz-overlay .paywall")
  const n = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("trapBook"))).length)
  assert.equal(n, 3, "aucune carte ne doit s'ajouter")
  await ctx.close()
})

test("Fou · en Gratuit, une partie enregistrée au niveau 4 renvoie au choix du niveau", { timeout: 30000 }, async () => {
  const { ctx, page } = await visitor({ robotGame: { level: 4, me: "w", moves: [] }, robotBest: 3 })
  await page.goto(BASE + "/robot/partie")
  await page.waitForURL(/\/robot$/)
  await page.waitForSelector(".level-row")
  assert.equal(await page.locator(".level-row.locked").count(), 2)
  await page.locator(".level-row.locked").first().click()
  await page.waitForSelector(".ui-modal .paywall")
  await ctx.close()
})

// Ceintures (PLAN-ceintures) : on les gagne à l'examen ; l'examen orange et au-delà demande le Club.
const ORANGE = ["fried-liver", "piege-de-lasker", "piege-de-mortimer", "piege-cambridge-springs", "piege-fajarowicz", "piege-magnus-smith", "arche-de-noe", "piege-de-l-elephant"]
const jaune = { obtenues: { 1: { n: 1, date: "2026-12-01", numero: "FDR-1-261201-AAAA" }, 2: { n: 2, date: "2026-12-02", numero: "FDR-2-261202-BBBB" } }, tentatives: [] }
const orangePret = { lessonProgress: Object.fromEntries(ORANGE.map((id) => [id, { vu: true }])), trapBook: Object.fromEntries(ORANGE.map((id) => [id, earned])), ceintures: jaune }

test("Ceintures · en Gratuit, 4 barrettes orange : on reste jaune, l'examen orange demande le Club", { timeout: 30000 }, async () => {
  const { ctx, page } = await visitor(orangePret)
  await page.goto(BASE + "/ceintures")
  await page.waitForSelector(".belt-hero strong")
  assert.match(await page.locator(".belt-hero strong").textContent(), /^Jaune/)
  assert.equal(await page.locator(".belt-barrettes li.done").count(), 4)
  await page.getByRole("button", { name: /Examen de la ceinture orange · Club/ }).click()
  await page.locator(".paywall").waitFor()
  await ctx.close()
})

test("Ceintures · en Club, la même progression ouvre l'examen orange", { timeout: 30000 }, async () => {
  const club = { id: "club", cycle: "mois", since: "2026-12-06", test: true }
  const { ctx, page } = await visitor({ ...orangePret, abonnement: club })
  await page.goto(BASE + "/ceintures")
  await page.getByRole("button", { name: "Passer l'examen de la ceinture orange" }).click()
  await page.waitForURL("**/ceintures/examen/3")
  await page.getByRole("button", { name: "Commencer l'examen" }).waitFor()
  await ctx.close()
})

test("Hors ligne · ouvrir une page jamais visitée affiche « Tu es hors ligne » + Réessayer (pas de plantage)", { timeout: 30000 }, async () => {
  const { ctx, page } = await visitor()
  await page.goto(BASE + "/jouer")
  await page.waitForSelector("button.play-card.primary")
  await ctx.setOffline(true)
  // navigation dans l'appli vers « Moi », dont le morceau n'a jamais été téléchargé
  await page.evaluate(() => { history.pushState(null, "", "/moi"); dispatchEvent(new PopStateEvent("popstate")) })
  await page.getByText("Tu es hors ligne").waitFor({ timeout: 10000 })
  assert.ok(await page.getByRole("button", { name: "Réessayer" }).isVisible())
  assert.ok(await page.locator("nav").first().isVisible(), "la barre de navigation doit rester là")
  await ctx.close()
})
