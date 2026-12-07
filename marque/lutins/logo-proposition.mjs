// Planche « nouveau logo » (proposition, rien n'est remplacé) : actuel vs nouveau, en icône et en bandeau.
import { readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { join, dirname } from "node:path"
import { fileURLToPath } from "node:url"
const ICI = dirname(fileURLToPath(import.meta.url))
const { Resvg } = createRequire(join(process.env.RESVG_DIR ?? ICI, "x.js"))("@resvg/resvg-js")
const b64 = (f) => `data:image/png;base64,${readFileSync(f).toString("base64")}`
const ancien = b64(join(ICI, "../../client/public/brand/icon-1024.png")), nouveau = b64(join(ICI, "png/B-logo.png"))
const im = (src, x, y, w, r = 0) => `<image href="${src}" x="${x}" y="${y}" width="${w}" height="${w}" ${r ? `clip-path="inset(0 round ${r}px)"` : ""}/>`
const t = (s, x, y, z, c = "#17301f", a = "start", w = 800) => `<text x="${x}" y="${y}" font-size="${z}" font-weight="${w}" font-family="Avenir Next, Arial" fill="${c}" text-anchor="${a}">${s}</text>`
const ligne = (src, y, titre) => t(titre, 40, y + 30, 30) + [220, 96, 48, 24].reduce((a, w, i) => {
  const x = 40 + [0, 250, 376, 454][i]; return a + im(src, x, y + 50 + (220 - w), w)
}, "")
let b = `<rect width="1400" height="900" fill="#f4f1e8"/>` + t("Nouveau logo : la tête du Fou (proposition, rien n'est changé)", 40, 64, 40)
b += ligne(ancien, 100, "Actuel") + ligne(nouveau, 420, "Proposé")
// bandeau du site (barre du haut, sur fond sombre)
b += `<rect x="560" y="150" width="800" height="250" rx="24" fill="#0f1f19"/>` + t("Barre du site · actuel", 590, 196, 24, "#ffe27a")
b += im(ancien, 590, 230, 120) + t("Fou du Roi", 730, 310, 64, "#ffffff", "start", 800)
b += `<rect x="560" y="470" width="800" height="250" rx="24" fill="#0f1f19"/>` + t("Barre du site · proposé", 590, 516, 24, "#ffe27a")
b += im(nouveau, 590, 550, 120) + t("Fou du Roi", 730, 630, 64, "#ffffff", "start", 800)
b += t("Le Fou garde le contour or (la marque reste dorée) ; en 24 px, on reconnaît la tête verte et dorée à grelots.", 40, 820, 26, "#17301f", "start", 600)
const s = `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="900">${b}</svg>`
writeFileSync(join(ICI, "png/logo-proposition.png"), new Resvg(s, { font: { loadSystemFonts: true } }).render().asPng())
console.log("ok")
