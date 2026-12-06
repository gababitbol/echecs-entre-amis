// node diff.mjs AVANT APRES [OUT]
// Compare les PNG de même nom ; affiche le % de pixels différents (tolérance d'anti-crénelage).
import fs from "node:fs"
import path from "node:path"
import { PNG } from "pngjs"
import pixelmatch from "pixelmatch"

const [A, B, OUT = path.join(process.argv[3] ?? ".", "diff")] = process.argv.slice(2)
if (!A || !B) { console.error("usage : node diff.mjs AVANT APRES [OUT]"); process.exit(2) }
fs.mkdirSync(OUT, { recursive: true })
const rows = []
for (const f of fs.readdirSync(A).filter((x) => x.endsWith(".png"))) {
  if (!fs.existsSync(path.join(B, f))) { rows.push([f, "absente"]); continue }
  const a = PNG.sync.read(fs.readFileSync(path.join(A, f)))
  const b = PNG.sync.read(fs.readFileSync(path.join(B, f)))
  const w = Math.min(a.width, b.width), h = Math.min(a.height, b.height)
  const crop = (img) => {
    if (img.width === w && img.height === h) return img.data
    const o = new PNG({ width: w, height: h }); PNG.bitblt(img, o, 0, 0, w, h, 0, 0); return o.data
  }
  const d = new PNG({ width: w, height: h })
  const n = pixelmatch(crop(a), crop(b), d.data, w, h, { threshold: 0.1, includeAA: false })
  fs.writeFileSync(path.join(OUT, f), PNG.sync.write(d))
  rows.push([f, `${((n / (w * h)) * 100).toFixed(2)} %`])
}
for (const [f, v] of rows) console.log(`${f.padEnd(24)} ${v}`)
