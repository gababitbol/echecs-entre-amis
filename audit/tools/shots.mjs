// node shots.mjs BASE OUTDIR [dark|light]
// Captures 390×844 des 11 pages de l'audit + axe-core. État du navigateur fixé :
// présentation déjà vue, 1er jour ancien, animations coupées, vidéos masquées.
// PAGES='[["design","/design"]]' ajoute des pages ; WIDTH/HEIGHT changent la taille.
import { chromium } from "playwright"
import AxeBuilder from "@axe-core/playwright"
import fs from "node:fs"

const [BASE, OUT, THEME = "dark"] = process.argv.slice(2)
if (!BASE || !OUT) { console.error("usage : node shots.mjs BASE OUTDIR [dark|light]"); process.exit(2) }
fs.mkdirSync(OUT, { recursive: true })
const PAGES = [["accueil", "/"], ["lecons", "/lecons"], ["jouer", "/jouer"], ["robot", "/robot"], ["partie-robot", "/robot/partie"], ["lecon", "/ecole/fried-liver"], ["ceintures", "/ceintures"], ["analyse", "/analyse"], ["moi", "/moi"], ["tarifs", "/club"], ["carnet", "/carnet"]]
const extra = process.env.PAGES ? JSON.parse(process.env.PAGES) : []
const only = process.env.ONLY_EXTRA === "1"
const WIDTH = Number(process.env.WIDTH || 390), HEIGHT = Number(process.env.HEIGHT || 844)

const b = await chromium.launch({ channel: "chrome" })
const c = await b.newContext({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1, isMobile: WIDTH < 800, hasTouch: WIDTH < 800, colorScheme: THEME === "light" ? "light" : "dark" })
await c.addInitScript((t) => {
  localStorage.setItem("welcomed", "1"); sessionStorage.setItem("introSeen", "1")
  localStorage.setItem("firstDay", JSON.stringify("2026-01-01"))
  if (t === "light") localStorage.setItem("theme", "light")
}, THEME)
const p = await c.newPage()
const axe = {}
for (const [name, path] of [...(only ? [] : PAGES), ...extra]) {
  await p.goto(BASE + path, { waitUntil: "networkidle", timeout: 45000 }).catch(() => {})
  await p.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important} video{visibility:hidden!important}" }).catch(() => {})
  await p.waitForTimeout(1200)
  await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: process.env.FULL === "1" })
  const r = await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze().catch(() => null)
  axe[name] = r ? r.violations.map((v) => `${v.id}(${v.nodes.length})`) : ["axe-fail"]
}
fs.writeFileSync(`${OUT}/axe.json`, JSON.stringify(axe, null, 1))
console.log(JSON.stringify(axe))
await b.close()
