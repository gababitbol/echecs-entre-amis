// Plan du site pour Google (dist/sitemap.xml). Ne fait rien tant que SITE_URL n'est pas défini.
// Exemple : SITE_URL=https://fouduroi.fr npm run build
import fs from "node:fs"
import path from "node:path"

const SITE = (process.env.SITE_URL || "").replace(/\/$/, "")
const dist = path.resolve("dist")
if (!SITE || !fs.existsSync(dist)) process.exit(0)

const ids = fs
  .readdirSync("src/lessons")
  .filter((f) => f.endsWith(".json"))
  .map((f) => f.slice(0, -5))
const pages = ["/", "/ecole", "/creer", ...ids.map((id) => `/ecole/${id}`)]
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${SITE}${p}</loc></url>`).join("\n")}
</urlset>
`
fs.writeFileSync(path.join(dist, "sitemap.xml"), xml)
fs.writeFileSync(path.join(dist, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`)
console.log(`sitemap.xml : ${pages.length} pages`)
