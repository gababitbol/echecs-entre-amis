// Rend les vidéos (un seul bundle) : node tools/render-all.mjs [--site] [id ...]
//   par défaut : 1080×1920 dans out/videos (pour TikTok, Instagram…)
//   --site     : 1080×1920 net (CRF 21, démarrage rapide), dans client/public/videos (pour le site)
//   --hq       : maître haute qualité (CRF 18, AAC 192 kb/s) ; avec --site, on en tire aussi
//                <id>.mp4 en 1080p ≈ 5 Mb/s et <id>-720.mp4 en 720p ≈ 2 Mb/s (le lecteur choisit)
//   --out DIR  : dossier de sortie
// Les vidéos déjà rendues sont sautées (supprime le fichier pour la refaire).
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { bundle } from "@remotion/bundler"
import { execFileSync } from "node:child_process"
import { renderMedia, selectComposition } from "@remotion/renderer"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const args = process.argv.slice(2)
const site = args.includes("--site")
const shorts = args.includes("--shorts")
const force = args.includes("--force")
const hq = args.includes("--hq")
const oi = args.indexOf("--out")
const outArg = oi >= 0 ? args[oi + 1] : null
if (oi >= 0 && (!outArg || outArg.startsWith("--"))) { console.error("--out demande un dossier"); process.exit(1) }
let ids = args.filter((a, i) => !a.startsWith("--") && (oi < 0 || i !== oi + 1))
if (!ids.length) {
  ids = fs.readdirSync(path.join(ROOT, "src/data")).map((f) => f.replace(/\.json$/, ""))
  // --shorts : seulement les vidéos courtes ; sinon seulement les vidéos de leçon (normale + lente)
  ids = ids.filter((i) => (shorts ? i.endsWith("-short") : !i.endsWith("-short")))
}
const outDir = outArg ? path.resolve(outArg) : site ? path.join(ROOT, "../client/public/videos") : shorts ? path.join(ROOT, "out/shorts") : path.join(ROOT, "out/videos")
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
    crf: hq ? 18 : site ? 21 : 20,
    x264Preset: "slow",
    pixelFormat: "yuv420p",
    ...(hq ? { audioCodec: "aac", audioBitrate: "192k" } : {}),
    outputLocation: out + ".part.mp4",
    // RENDER_CONCURRENCY=2 : rendu plus lent mais qui laisse l'ordinateur tranquille
    ...(process.env.RENDER_CONCURRENCY ? { concurrency: Number(process.env.RENDER_CONCURRENCY) } : {}),
  })
  // +faststart : la vidéo démarre avant d'être entièrement téléchargée
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", out + ".part.mp4", "-c", "copy", "-movflags", "+faststart", out])
  fs.rmSync(out + ".part.mp4")
  if (hq && site) {
    // versions du site tirées du maître : 1080p ≈ 5 Mb/s, 720p ≈ 2 Mb/s (connexions lentes)
    const master = out.replace(/\.mp4$/, "-master.mp4")
    fs.renameSync(out, master)
    const enc = (vf, br, max, dest) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", master, "-vf", vf, "-c:v", "libx264", "-preset", "slow", "-profile:v", "high",
      "-b:v", br, "-maxrate", max, "-bufsize", "8M", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", dest])
    enc("scale=1080:1920:flags=lanczos", "5M", "6M", out)
    enc("scale=720:1280:flags=lanczos", "2M", "2.5M", out.replace(/\.mp4$/, "-720.mp4"))
  }
  console.log(`ok ${id} (${Math.round((Date.now() - t) / 1000)} s)`)
}
