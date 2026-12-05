// Rend les vidéos (un seul bundle) : node tools/render-all.mjs [--site] [id ...]
//   par défaut : 1080×1920 dans out/videos (pour TikTok, Instagram…)
//   --site     : 720×1280, plus léger, dans client/public/videos (pour le site)
// Les vidéos déjà rendues sont sautées (supprime le fichier pour la refaire).
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { bundle } from "@remotion/bundler"
import { renderMedia, selectComposition } from "@remotion/renderer"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const args = process.argv.slice(2)
const site = args.includes("--site")
const shorts = args.includes("--shorts")
const force = args.includes("--force")
let ids = args.filter((a) => !a.startsWith("--"))
if (!ids.length) {
  ids = fs.readdirSync(path.join(ROOT, "src/data")).map((f) => f.replace(/\.json$/, ""))
  // --shorts : seulement les vidéos courtes ; sinon seulement les vidéos de leçon (normale + lente)
  ids = ids.filter((i) => (shorts ? i.endsWith("-short") : !i.endsWith("-short")))
}
const outDir = site ? path.join(ROOT, "../client/public/videos") : shorts ? path.join(ROOT, "out/shorts") : path.join(ROOT, "out/videos")
fs.mkdirSync(outDir, { recursive: true })

const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), publicDir: path.join(ROOT, "public"), enableCaching: false })
for (const id of ids) {
  const out = path.join(outDir, `${id}.mp4`)
  if (!force && fs.existsSync(out)) continue
  const t = Date.now()
  const composition = await selectComposition({ serveUrl, id })
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    crf: site ? 27 : 20,
    scale: site ? 2 / 3 : 1,
    outputLocation: out + ".part.mp4",
  })
  fs.renameSync(out + ".part.mp4", out)
  console.log(`ok ${id} (${Math.round((Date.now() - t) / 1000)} s)`)
}
