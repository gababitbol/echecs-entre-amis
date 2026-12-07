// Applique le logo du Fou (B-logo : tête de Pico dans la pastille cerclée d'or) à toutes les images de marque du site.
//   RESVG_DIR=<dossier où @resvg/resvg-js est installé> node marque/lutins/brand-export.mjs
import { readFileSync, writeFileSync, existsSync, copyFileSync } from "fs"
import { createRequire } from "module"
import { dirname, join } from "path"
import { fileURLToPath } from "url"
const here = dirname(fileURLToPath(import.meta.url))
const B = join(here, "../../client/public/brand")
const { Resvg } = createRequire(import.meta.url)(process.env.RESVG_DIR + "/node_modules/@resvg/resvg-js")
const logo = readFileSync(join(here, "svg/B-logo.svg"), "utf8").replace(/ width="1024" height="1024"/, "")
const inner = logo.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "")
if (!existsSync(join(B, "mark-ancien.svg"))) copyFileSync(join(B, "mark.svg"), join(B, "mark-ancien.svg"))
writeFileSync(join(B, "mark.svg"), readFileSync(join(here, "svg/B-logo.svg"), "utf8")) // garde width/height : le canvas du diplôme en a besoin
// icône carrée (favicon, PWA, iOS) : fond vert sombre plein, pastille presque bord à bord
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect width="1024" height="1024" fill="#0f1f19"/><g transform="translate(31 31) scale(0.94)">${inner}</g></svg>`
writeFileSync(join(B, "icon.svg"), icon)
const png = (svg, w, file, opts = {}) => writeFileSync(join(B, file), new Resvg(svg, { fitTo: { mode: "width", value: w }, font: { loadSystemFonts: true }, ...opts }).render().asPng())
png(icon, 1024, "icon-1024.png"); png(icon, 512, "icon-512.png"); png(icon, 192, "icon-192.png"); png(icon, 180, "apple-touch-icon.png")
// photo de profil TikTok / Instagram (rognée en rond par les réseaux) : la pastille remplit le carré
const profil = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect width="1024" height="1024" fill="#0f1f19"/><g transform="translate(-10 -10) scale(1.02)">${inner}</g></svg>`
writeFileSync(join(B, "profile.svg"), profil)
png(profil, 1080, "profile-1080.png")
// image de partage : og.svg référence mark.svg
png(readFileSync(join(B, "og.svg"), "utf8").replace('href="mark.svg"', `href="data:image/svg+xml;base64,${Buffer.from(logo).toString("base64")}"`), 1200, "og.png")
console.log("ok")
