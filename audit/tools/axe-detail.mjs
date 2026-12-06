// node axe-detail.mjs BASE dark|light /chemin… : détail de chaque erreur axe-core (W=largeur).
import { chromium } from "playwright"
import AxeBuilder from "@axe-core/playwright"
const [BASE, theme, ...paths] = process.argv.slice(2)
const b = await chromium.launch({ channel: "chrome" })
const c = await b.newContext({ viewport: { width: Number(process.env.W || 390), height: 844 }, colorScheme: theme })
await c.addInitScript((t) => { localStorage.setItem("welcomed", "1"); sessionStorage.setItem("introSeen", "1"); if (t === "light") localStorage.setItem("theme", "light") }, theme)
const p = await c.newPage()
for (const path of paths) {
  await p.goto(BASE + path, { waitUntil: "networkidle" }); await p.waitForTimeout(800)
  const r = await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()
  for (const v of r.violations) for (const n of v.nodes) console.log(path, v.id, n.target.join(" "), (n.any[0]?.message || "").slice(0, 140))
}
await b.close()
