// Liste pour le site les vidéos disponibles et le début de chaque passage (en secondes),
// pour passer de ×1 à ×0,5 au même endroit : node tools/export-site.mjs
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { execFileSync } from "node:child_process"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const VID = path.join(ROOT, "../client/public/videos")
const marks = (d) => [0, d.scenes.boardStart, ...d.plies.map((p) => p.think ?? p.start), d.scenes.outroStart].map((f) => +(f / d.fps).toFixed(2))
// Moments « À toi de jouer » : [demi-coup, début de la réflexion, début du coup] en secondes.
// Le site met la vidéo en pause là et te fait jouer le coup sur l'échiquier.
const quiz = (d) => d.plies.flatMap((p, i) => (p.think === undefined ? [] : [[i, +(p.think / d.fps).toFixed(2), +(p.start / d.fps).toFixed(2)]]))
const out = {}
const posters = {}
fs.mkdirSync(path.join(VID, "posters"), { recursive: true })
for (const f of fs.readdirSync(path.join(ROOT, "src/data"))) {
  const id = f.replace(/\.json$/, "")
  if (id.endsWith("-lent") || id.endsWith("-short")) continue
  if (!fs.existsSync(path.join(VID, `${id}.mp4`))) continue
  const d = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data", f), "utf8"))
  const entry = { n: marks(d), q: quiz(d), d: +(d.durationInFrames / d.fps).toFixed(1) }
  const slow = path.join(ROOT, "src/data", `${id}-lent.json`)
  if (fs.existsSync(slow) && fs.existsSync(path.join(VID, `${id}-lent.mp4`))) {
    const ds = JSON.parse(fs.readFileSync(slow, "utf8"))
    entry.l = marks(ds)
    entry.ql = quiz(ds)
  }
  out[id] = entry
  // vignette : l'image du tampon final (« ÉCHEC ET MAT », « DAME GAGNÉE »…)
  const jpg = path.join(VID, "posters", `${id}.jpg`)
  if (!fs.existsSync(jpg) || process.argv.includes("--posters")) {
    const last = d.plies[d.plies.length - 1]
    const at = (last.start + 32 + 70) / d.fps
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", String(at), "-i", path.join(VID, `${id}.mp4`), "-frames:v", "1", "-vf", "scale=720:-2", "-q:v", "3", jpg])
  }
  posters[id] = `/videos/posters/${id}.jpg`
}
fs.writeFileSync(path.join(ROOT, "../client/src/posters.json"), JSON.stringify(posters))
fs.writeFileSync(path.join(ROOT, "../client/src/videos.json"), JSON.stringify(out))
console.log(`${Object.keys(out).length} vidéos pour le site`)
