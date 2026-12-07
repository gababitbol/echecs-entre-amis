// Salle entre amis : « Fou commentateur » et « Partie avec jokers » ne s'activent
// que si les DEUX joueurs les cochent. BASE=http://localhost:3001 par défaut.
import { test, before, after } from "node:test"
import assert from "node:assert/strict"
import { chromium } from "playwright"

const BASE = (process.env.BASE || "http://localhost:3001").replace(/\/$/, "")
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: "dark" }
let browser
before(async () => { browser = await chromium.launch({ channel: "chrome" }) })
after(async () => { await browser?.close() })

test("S1 · options de salle : actives seulement si les deux joueurs sont d'accord", { timeout: 90000 }, async () => {
  const a = await browser.newContext(PHONE)
  const pa = await a.newPage()
  await pa.goto(BASE + "/creer")
  await pa.getByText("Partie avec jokers").click()
  await pa.getByText("Fou commentateur").click()
  await pa.click(".create-btn")
  await pa.waitForSelector(".waiting-room .salle-options", { timeout: 70000 })
  const url = pa.url()

  const b = await browser.newContext(PHONE)
  const pb = await b.newPage()
  await pb.goto(url)
  await pb.waitForFunction(() => document.querySelectorAll("[data-square]").length === 64)
  // l'ami voit ce que le créateur propose, rien n'est encore actif
  await pb.waitForSelector(".salle-options")
  assert.match(await pb.locator(".salle-options").textContent(), /Ton ami le propose/)
  assert.equal(await pb.$(".joker-btn"), null, "jokers actifs sans l'accord de l'ami")
  // il accepte les jokers seulement
  await pb.getByText("Partie avec jokers").click()
  await pb.waitForSelector(".joker-btn")
  await pa.waitForSelector(".joker-btn")
  assert.match(await pa.locator(".salle-option.on").textContent(), /jokers/)
  assert.equal(await pa.locator(".salle-option.on").count(), 1, "le Fou ne doit pas être actif : l'ami ne l'a pas coché")
  await a.close()
  await b.close()
})

test("S2 · revanche : l'accord de chacun suit le joueur, pas la couleur", async () => {
  const { createRoom, seatPlayer, colorOf, setOption, resign, offerRematch } = await import("../../../server/rooms.js")
  const room = createRoom({ color: "w", jokers: true })
  seatPlayer(room, "A"); seatPlayer(room, "B")
  const a = colorOf(room, "A"), b = colorOf(room, "B")
  setOption(room, "A", "jokers", true)
  setOption(room, "B", "jokers", false)
  resign(room, "A")
  offerRematch(room, "A"); offerRematch(room, "B")
  assert.equal(colorOf(room, "A"), b, "les couleurs sont inversées")
  // A rejoue avec l'autre couleur : son accord le suit, B n'a toujours rien accepté
  assert.equal(room.options.jokers[colorOf(room, "A")], true)
  assert.equal(room.options.jokers[colorOf(room, "B")], false)
  assert.equal(a !== b, true)
})
