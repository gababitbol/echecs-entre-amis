// Le carnet de jokers (section 5) : compteur du jour selon l'offre, joker en partie (3 niveaux),
// plus de jokers → le Fou + l'offre, maîtrise plus lente après un joker.
import { test, before, after } from "node:test"
import assert from "node:assert/strict"
import { chromium } from "playwright"

const BASE = (process.env.BASE || "http://localhost:3001").replace(/\/$/, "")
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: "dark" }
const parisDay = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" })
const today = () => new Date().toLocaleDateString("sv-SE")
const LEGAL = ["e4", "e5", "Nf3", "d6", "Bc4", "Bg4", "Nc3", "g6", "Nxe5", "Bxd1"] // juste avant le coup clé Fxf7+
const carte = { "mat-de-legal": { wins: 1, fails: 0, next: "2099-01-01" } }
let browser
before(async () => { browser = await chromium.launch({ channel: "chrome" }) })
after(async () => { await browser?.close() })
async function visitor(storage = {}) {
  const ctx = await browser.newContext(PHONE)
  await ctx.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)) }, storage)
  return { ctx, page: await ctx.newPage() }
}

test("Carnet · « Tes jokers aujourd'hui » selon l'offre (Gratuit 3, Club 10, Maître illimités) + la phrase", { timeout: 40000 }, async () => {
  for (const [offre, attendu] of [[null, "3 / 3"], ["club", "10 / 10"], ["maitre", "illimités"]]) {
    const { ctx, page } = await visitor(offre ? { abonnement: { id: offre, cycle: "mois", since: today(), test: true } } : {})
    await page.goto(BASE + "/carnet")
    const txt = await page.locator(".jokers-jour").textContent()
    assert.ok(txt.includes(attendu), `${offre ?? "gratuit"} : ${txt}`)
    assert.ok(await page.getByText("Chaque piège que tu apprends devient un joker. En partie, il te souffle le bon coup.").isVisible())
    await ctx.close()
  }
})

test("Partie contre le Fou · le joker brille sur le piège d'une de mes cartes, puis 3 niveaux d'aide pour 1 joker", { timeout: 60000 }, async () => {
  const { ctx, page } = await visitor({ trapBook: carte, robotGame: { level: 1, me: "w", moves: LEGAL } })
  await page.goto(BASE + "/robot/partie")
  await page.waitForSelector(".joker-btn.glow", { timeout: 20000 })
  await page.locator(".joker-btn").click()
  await page.waitForSelector(".fou-bulle")
  assert.match(await page.locator(".fou-bulle").textContent(), /ta carte « Le mat de Légal »/)
  await page.locator(".joker-btn").click() // 2 : la pièce s'allume
  await page.locator(".joker-btn").click() // 3 : la flèche
  await page.waitForFunction(() => document.querySelectorAll("svg line, svg path[marker-end], [data-arrow]").length > 0 || document.body.innerHTML.includes("arrow"), null, { timeout: 5000 })
  const used = await page.evaluate(() => JSON.parse(localStorage.getItem("jokers")).used)
  assert.equal(used, 1, "les 3 niveaux coûtent un seul joker")
  const aide = await page.evaluate(() => JSON.parse(localStorage.getItem("trapBook"))["mat-de-legal"].aide)
  assert.equal(aide, true, "la carte est marquée « aidée »")
  await ctx.close()
})

test("Plus de jokers · le Fou charrie et propose l'offre qui en donne plus (Élève : 5 par jour)", { timeout: 40000 }, async () => {
  const { ctx, page } = await visitor({ trapBook: carte, robotGame: { level: 1, me: "w", moves: LEGAL }, jokers: { day: parisDay(), used: 3 } })
  await page.goto(BASE + "/robot/partie")
  await page.waitForSelector(".joker-btn:not([disabled])")
  await page.locator(".joker-btn").click()
  await page.waitForSelector(".fou-bulle")
  await page.waitForSelector(".paywall-cta")
  assert.match(await page.locator(".paywall-cta").textContent(), /Élève/)
  await ctx.close()
})

test("Maîtrise · après un joker sur la carte, la réussite suivante ne donne pas d'étoile", { timeout: 40000 }, async () => {
  const { ctx, page } = await visitor({ trapBook: { "mat-de-legal": { wins: 1, fails: 0, next: today(), aide: true } } })
  await page.goto(BASE + "/carnet/mat-de-legal")
  await page.waitForSelector('[data-square="c4"] [data-piece]')
  await page.tap('[data-square="c4"]')
  await page.tap('[data-square="f7"]')
  await page.waitForSelector(".quiz-result")
  const e = await page.evaluate(() => JSON.parse(localStorage.getItem("trapBook"))["mat-de-legal"])
  assert.equal(e.wins, 1, "pas d'étoile en plus")
  assert.equal(e.aide, false)
  await ctx.close()
})
