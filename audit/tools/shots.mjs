// node shots.mjs BASE OUTDIR [dark|light]
// Captures 390×844 des écrans de l'audit + axe-core. Chaque écran a son état (partie en cours,
// leçon ouverte, murs payants…) ; le script échoue si un écran manque ou si axe trouve une erreur.
// PAGES='[["design","/design"]]' ajoute des pages ; WIDTH/HEIGHT changent la taille.
import { chromium } from "playwright"
import AxeBuilder from "@axe-core/playwright"
import fs from "node:fs"

const [BASE, OUT, THEME = "dark"] = process.argv.slice(2)
if (!BASE || !OUT) { console.error("usage : node shots.mjs BASE OUTDIR [dark|light]"); process.exit(2) }
fs.mkdirSync(OUT, { recursive: true })
// [nom, chemin, élément attendu, état à poser avant (localStorage)] : chaque écran est dans un état réel
const day = new Date().toLocaleDateString("sv-SE")
const CLUB = { abonnement: { id: "club", cycle: "mois", since: day, test: true } }
const PAGES = [
  ["accueil", "/", "video.feed-video", {}],
  ["mur-fil", "/", ".paywall", { freeViews: { day, ids: ["a", "b"] } }],
  ["lecons", "/lecons", ".lesson-tile, .tile, a[href^='/ecole/']", {}],
  ["jouer", "/jouer", "button.play-card.primary", {}],
  ["robot", "/robot", ".level-row", {}],
  ["partie-robot", "/robot/partie", "[data-square]", { robotGame: { level: 1, me: "w", moves: [] } }],
  ["lecon", "/ecole/fried-liver", ".motion-video video", CLUB],
  ["lecon-mur", "/ecole/fried-liver", ".paywall", {}],
  ["ceintures", "/ceintures", ".belt-hero", {}],
  ["analyse", "/analyse", "main", {}],
  ["moi", "/moi", ".me-head", {}],
  ["tarifs", "/club", ".offre-carte.star", {}],
  ["carnet", "/carnet", ".card", {}],
]
const extra = process.env.PAGES ? JSON.parse(process.env.PAGES) : []
const only = process.env.ONLY_EXTRA === "1"
const WIDTH = Number(process.env.WIDTH || 390), HEIGHT = Number(process.env.HEIGHT || 844)

const b = await chromium.launch({ channel: "chrome" })
const axe = {}
const problems = []
for (const [name, path, expect = "main", seed = {}] of [...(only ? [] : PAGES), ...extra]) {
  // un visiteur neuf par écran, avec l'état voulu
  const c = await b.newContext({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1, isMobile: WIDTH < 800, hasTouch: WIDTH < 800, colorScheme: THEME === "light" ? "light" : "dark" })
  await c.addInitScript(([t, seed]) => {
    localStorage.setItem("firstDay", JSON.stringify("2026-01-01"))
    if (t === "light") localStorage.setItem("theme", "light")
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, JSON.stringify(v))
  }, [THEME, seed])
  const p = await c.newPage()
  try {
    await p.goto(BASE + path, { waitUntil: "networkidle", timeout: 45000 })
    await p.waitForSelector(expect, { timeout: 15000 })
    const at = new URL(p.url()).pathname
    if (at !== path.split("?")[0]) problems.push(`${name} : arrivé sur ${at} au lieu de ${path}`)
  } catch (e) {
    problems.push(`${name} : ${e.message.split("\n")[0]}`)
  }
  await p.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important} video{visibility:hidden!important}" }).catch(() => {})
  await p.waitForTimeout(1200)
  await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: process.env.FULL === "1" })
  const r = await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze().catch(() => null)
  axe[name] = r ? r.violations.map((v) => `${v.id}(${v.nodes.length})`) : ["axe-fail"]
  if (axe[name].length) problems.push(`${name} : ${axe[name].join(", ")}`)
  await c.close()
}
fs.writeFileSync(`${OUT}/axe.json`, JSON.stringify(axe, null, 1))
console.log(JSON.stringify(axe))
await b.close()
// une capture incomplète ou une erreur d'accessibilité fait échouer l'audit
if (problems.length) { console.error("Problèmes :\n- " + problems.join("\n- ")); process.exit(1) }
