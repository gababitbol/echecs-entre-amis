// node journeys.mjs BASE [OUTDIR]
// P3 : créer une salle 6 fois (succès = lien WhatsApp affiché) ; au 1er essai, un ami rejoint.
// P5 : à deux sur un téléphone, un coup au toucher (e2 puis e4) et un coup en glissant (d7 → d5).
// États de l'échiquier capturés : sélection (coups possibles), dernier coup.
import { chromium } from "playwright"
import fs from "node:fs"

const [BASE, OUT = "journeys-out"] = process.argv.slice(2)
if (!BASE) { console.error("usage : node journeys.mjs BASE [OUTDIR]"); process.exit(2) }
fs.mkdirSync(OUT, { recursive: true })
const M = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: "dark" }
const init = () => { localStorage.setItem("welcomed", "1"); sessionStorage.setItem("introSeen", "1") }
const waitFor = async (p, sel, ms) => {
  const t = Date.now()
  while (Date.now() - t < ms) {
    if (await p.$(sel)) return Date.now() - t
    if (await p.$("text=ne répond pas")) return -1
    await p.waitForTimeout(100)
  }
  return null
}

const b = await chromium.launch({ channel: "chrome" })
const res = { P3: [], P5: {} }

for (let i = 0; i < 6; i++) {
  const c = await b.newContext(M); await c.addInitScript(init)
  const p = await c.newPage()
  await p.goto(BASE + "/jouer", { waitUntil: "networkidle" })
  await p.click("button.play-card.primary")
  const ms = await waitFor(p, "a.whatsapp", 70000)
  const r = { essai: i + 1, ok: ms > 0, ms }
  if (ms > 0 && i === 0) {
    const c2 = await b.newContext(M); const p2 = await c2.newPage()
    await p2.goto(p.url(), { waitUntil: "commit" })
    for (let k = 0; k < 300; k++) {
      if ((await p2.$$("[data-square]")).length === 64) { r.amiRejoint = true; break }
      await p2.waitForTimeout(100)
    }
    await c2.close()
  }
  res.P3.push(r); await c.close()
}

{
  const c = await b.newContext(M); await c.addInitScript(init)
  const p = await c.newPage()
  await p.goto(BASE + "/local", { waitUntil: "networkidle" })
  await p.waitForSelector('[data-square="e2"]')
  await p.tap('[data-square="e2"]')
  await p.waitForTimeout(300)
  await p.screenshot({ path: `${OUT}/P5-selection.png` })
  await p.tap('[data-square="e4"]')
  await p.waitForTimeout(500)
  res.P5.toucher = !!(await p.$('[data-square="e4"] [data-piece]'))
  const a = await (await p.$('[data-square="d7"]')).boundingBox()
  const z = await (await p.$('[data-square="d5"]')).boundingBox()
  await p.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await p.mouse.down()
  await p.mouse.move(z.x + z.width / 2, z.y + z.height / 2, { steps: 12 }); await p.mouse.up()
  await p.waitForTimeout(500)
  res.P5.glisser = !!(await p.$('[data-square="d5"] [data-piece]'))
  await p.screenshot({ path: `${OUT}/P5-dernier-coup.png` })
  await c.close()
}

console.log(JSON.stringify(res, null, 1))
fs.writeFileSync(`${OUT}/journeys.json`, JSON.stringify(res, null, 2))
await b.close()
const okP3 = res.P3.filter((r) => r.ok).length
process.exit(okP3 === 6 && res.P5.toucher && res.P5.glisser ? 0 : 1)
