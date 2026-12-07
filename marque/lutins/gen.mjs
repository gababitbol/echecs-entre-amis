// Propositions du nouveau Fou (petit lutin bouffon) : 3 personnages × (3 expressions, logo, scène).
// Tout est dessiné en SVG (vectoriel : net en icône comme en vidéo), puis photographié en PNG par le
// Chrome sans fenêtre de Remotion.  node marque/lutins/gen.mjs
import { writeFileSync, mkdirSync, readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const ICI = dirname(fileURLToPath(import.meta.url))
const OUT = join(ICI, "png"), SVG = join(ICI, "svg")
mkdirSync(OUT, { recursive: true }); mkdirSync(SVG, { recursive: true })
// resvg (libre, gratuit) : chemin donné par RESVG_DIR (npm i @resvg/resvg-js)
const { Resvg } = createRequire(join(process.env.RESVG_DIR ?? ICI, "x.js"))("@resvg/resvg-js")

// ---------- palette (plus vive que l'actuelle) ----------
const C = {
  trait: "#17301f", vert: "#1fbf5b", vertFonce: "#0e8a3e", vertClair: "#7be495",
  or: "#ffc629", orFonce: "#e89a00", orClair: "#ffe27a",
  peau: "#ffd8b5", peauOmbre: "#f3b88f", joue: "#ff8a9a", blanc: "#ffffff", langue: "#ff5d73", bouche: "#7a1f2b",
  menthe: "#9dedb4", mentheOmbre: "#6fd18f", larme: "#5ec8ff", fond: "#0f1f19", fond2: "#1b3328",
}
const T = `stroke="${C.trait}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`

// ---------- grelot ----------
const grelot = (x, y, r = 15) => `<g>
  <circle cx="${x}" cy="${y}" r="${r}" fill="${C.or}" ${T}/>
  <path d="M${x - r * 0.55} ${y + r * 0.15} H${x + r * 0.55}" stroke="${C.trait}" stroke-width="4" stroke-linecap="round"/>
  <circle cx="${x}" cy="${y + r * 0.45}" r="${r * 0.16}" fill="${C.trait}"/>
  <circle cx="${x - r * 0.35}" cy="${y - r * 0.4}" r="${r * 0.22}" fill="${C.orClair}"/></g>`

// ---------- visage : yeux, sourcils, bouche selon l'expression ----------
function oeil(x, y, r, e, cote, peau) {
  const dx = cote * 0 // regard
  if (e === "fier" || e === "endormi") // yeux fermés, contents (fier) ou détendus (endormi)
    return `<path d="M${x - r} ${y} Q${x} ${y + r * (e === "fier" ? 0.75 : 0.4)} ${x + r} ${y}" fill="none" stroke="${C.trait}" stroke-width="9" stroke-linecap="round"/>`
  if (e === "mdr" || (e === "encourageant" && cote > 0)) // yeux fermés de rire : arcs ^^ (clin d'œil pour encourager)
    return `<path d="M${x - r} ${y + r * 0.25} Q${x} ${y - r * 1.1} ${x + r} ${y + r * 0.25}" fill="none" stroke="${C.trait}" stroke-width="9" stroke-linecap="round"/>`
  const R = e === "choque" ? r * 1.18 : r
  const ry = R * 1.15
  const pr = e === "choque" ? R * 0.34 : R * 0.6
  const [ox, oy] = { moqueur: [0.32, 0.18], choque: [0, 0], decu: [0, 0.38], concentre: [-0.22, 0.28] }[e] ?? [0, 0.1]
  const px = x + dx + R * ox, py = y + R * oy
  let s = `<ellipse cx="${x}" cy="${y}" rx="${R}" ry="${ry}" fill="${C.blanc}" ${T}/>
    <circle cx="${px}" cy="${py}" r="${pr}" fill="${C.trait}"/>
    <circle cx="${px - pr * 0.38}" cy="${py - pr * 0.42}" r="${pr * 0.34}" fill="${C.blanc}"/>
    <circle cx="${px + pr * 0.35}" cy="${py + pr * 0.4}" r="${pr * 0.14}" fill="${C.blanc}"/>`
  const lid = { moqueur: cote < 0 ? 0.25 : 0.5, decu: 0.42, concentre: 0.46 }[e]
  if (lid) { // paupière mi-close (malin, déçu, concentré)
    const h = lid
    const yl = y - ry + ry * 2 * h
    s += `<path d="M${x - R - 4} ${y - ry - 6} H${x + R + 4} V${yl} Q${x} ${yl + 8} ${x - R - 4} ${yl} Z" fill="${peau}"/>
      <path d="M${x - R} ${yl} Q${x} ${yl + 8} ${x + R} ${yl}" fill="none" stroke="${C.trait}" stroke-width="7" stroke-linecap="round"/>`
  }
  return s
}
function sourcil(x, y, r, e, cote) {
  const w = r * 0.9
  let a, b, c // gauche, milieu, droite (y)
  if (e === "moqueur") [a, b, c] = cote < 0 ? [y - 22, y - 34, y - 26] : [y - 6, y - 2, y + 4]
  else if (e === "choque") [a, b, c] = [y - 36, y - 46, y - 36]
  else if (e === "fier") [a, b, c] = [y - 24, y - 34, y - 24]
  else if (e === "encourageant") [a, b, c] = [y - 30, y - 40, y - 30]
  else if (e === "endormi") [a, b, c] = [y - 12, y - 14, y - 12]
  else if (e === "decu") [a, b, c] = cote < 0 ? [y - 6, y - 14, y - 30] : [y - 30, y - 14, y - 6]
  else if (e === "concentre") [a, b, c] = cote < 0 ? [y - 28, y - 18, y - 4] : [y - 4, y - 18, y - 28]
  else [a, b, c] = cote < 0 ? [y - 14, y - 30, y - 30] : [y - 30, y - 30, y - 14]
  if (e === "moqueur" && cote > 0) [a, c] = [c - 4, a + 6]
  return `<path d="M${x - w} ${a} Q${x} ${b - 6} ${x + w} ${c}" fill="none" stroke="${C.trait}" stroke-width="10" stroke-linecap="round"/>`
}
function bouche(x, y, w, e) {
  if (e === "moqueur") // sourire en coin + petite langue
    return `<path d="M${x - w * 0.55} ${y + 4} Q${x + w * 0.1} ${y + 20} ${x + w * 0.6} ${y - 14}" fill="none" stroke="${C.trait}" stroke-width="8" stroke-linecap="round"/>
      <path d="M${x + w * 0.2} ${y + 9} q12 20 26 2" fill="${C.langue}" ${T}/>`
  if (e === "fier") // grand sourire fermé, sûr de lui
    return `<path d="M${x - w * 0.5} ${y - 2} Q${x} ${y + w * 0.5} ${x + w * 0.5} ${y - 2}" fill="none" stroke="${C.trait}" stroke-width="8" stroke-linecap="round"/>
      <path d="M${x + w * 0.44} ${y - 10} l10 6" stroke="${C.trait}" stroke-width="6" stroke-linecap="round"/>`
  if (e === "decu")
    return `<path d="M${x - w * 0.34} ${y + 16} Q${x} ${y - 6} ${x + w * 0.34} ${y + 16}" fill="none" stroke="${C.trait}" stroke-width="8" stroke-linecap="round"/>`
  if (e === "concentre") // bouche pincée sur le côté, bout de langue
    return `<path d="M${x - w * 0.12} ${y + 8} L${x + w * 0.3} ${y + 2}" stroke="${C.trait}" stroke-width="8" stroke-linecap="round"/>
      <path d="M${x + w * 0.22} ${y + 4} q10 14 18 -2" fill="${C.langue}" ${T}/>`
  if (e === "encourageant")
    return `<path d="M${x - w * 0.46} ${y - 2} Q${x} ${y + w * 0.78} ${x + w * 0.46} ${y - 2} Q${x} ${y + 6} ${x - w * 0.46} ${y - 2}Z" fill="${C.bouche}" ${T}/>
      <path d="M${x - w * 0.2} ${y + w * 0.4} Q${x} ${y + w * 0.2} ${x + w * 0.2} ${y + w * 0.4} Q${x} ${y + w * 0.52} ${x - w * 0.2} ${y + w * 0.4}Z" fill="${C.langue}"/>`
  if (e === "endormi")
    return `<ellipse cx="${x}" cy="${y + 8}" rx="${w * 0.1}" ry="${w * 0.13}" fill="${C.bouche}" ${T.replace('6"', '5"')}/>`
  if (e === "choque")
    return `<ellipse cx="${x}" cy="${y + 10}" rx="${w * 0.32}" ry="${w * 0.42}" fill="${C.bouche}" ${T}/>
      <ellipse cx="${x}" cy="${y + 10 + w * 0.2}" rx="${w * 0.2}" ry="${w * 0.14}" fill="${C.langue}"/>`
  // mdr : grande bouche ouverte, dents du haut, langue
  return `<path d="M${x - w * 0.62} ${y - 6} Q${x} ${y - 2} ${x + w * 0.62} ${y - 6} Q${x + w * 0.5} ${y + w * 0.75} ${x} ${y + w * 0.95} Q${x - w * 0.5} ${y + w * 0.75} ${x - w * 0.62} ${y - 6} Z" fill="${C.bouche}" ${T}/>
    <path d="M${x - w * 0.45} ${y - 2} H${x + w * 0.45} V${y + 10} Q${x} ${y + 14} ${x - w * 0.45} ${y + 10} Z" fill="${C.blanc}"/>
    <path d="M${x - w * 0.3} ${y + w * 0.62} Q${x} ${y + w * 0.3} ${x + w * 0.3} ${y + w * 0.62} Q${x} ${y + w * 0.8} ${x - w * 0.3} ${y + w * 0.62} Z" fill="${C.langue}"/>`
}
function visage(f, e, peau) {
  const { ex, ey, er, gap, my, mw, joues = true } = f
  let s = ""
  if (joues) s += `<ellipse cx="${ex - gap - er * 0.6}" cy="${ey + er * 1.45}" rx="${er * 0.62}" ry="${er * 0.38}" fill="${C.joue}" opacity=".75"/>
    <ellipse cx="${ex + gap + er * 0.6}" cy="${ey + er * 1.45}" rx="${er * 0.62}" ry="${er * 0.38}" fill="${C.joue}" opacity=".75"/>`
  for (const cote of [-1, 1]) {
    const x = ex + cote * gap
    s += oeil(x, ey, er, e, cote, peau) + sourcil(x, ey - er * 1.15, er, e, cote)
  }
  s += bouche(ex, my, mw, e)
  if (e === "mdr") s += `<path d="M${ex - gap - er * 1.4} ${ey + 4} q-18 10 -14 30 q14 -4 14 -30Z" fill="${C.larme}" ${T.replace('6"', '4"')}/>
    <path d="M${ex + gap + er * 1.4} ${ey + 4} q18 10 14 30 q-14 -4 -14 -30Z" fill="${C.larme}" ${T.replace('6"', '4"')}/>`
  const etoile = (x, y, r) => `<path d="M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3}Z" fill="${C.or}" ${T.replace('6"', '4"')}/>`
  if (e === "fier") s += etoile(ex + 130, ey - 150, 20) + etoile(ex - 140, ey - 130, 13)
  if (e === "encourageant") s += etoile(ex + 135, ey - 150, 18) + etoile(ex + 160, ey - 105, 10)
  if (e === "concentre") s += `<path d="M${ex - gap - er * 1.8} ${ey - er * 1.1} q-12 20 0 30 q12 -10 0 -30Z" fill="${C.larme}" ${T.replace('6"', '4"')}/>`
  if (e === "endormi") s += `<g font-family="Arial Rounded MT Bold, Arial" font-weight="900" fill="${C.blanc}" stroke="${C.trait}" stroke-width="4" paint-order="stroke"><text x="${ex + 90}" y="${ey - 130}" font-size="52">Z</text><text x="${ex + 132}" y="${ey - 168}" font-size="40">z</text><text x="${ex + 164}" y="${ey - 198}" font-size="30">z</text></g>`
  if (e === "choque") s += `<path d="M${ex + gap + er * 1.7} ${ey - er * 1.3} q-12 20 0 30 q12 -10 0 -30Z" fill="${C.larme}" ${T.replace('6"', '4"')}/>`
  return s
}

// ---------- les 3 personnages (viewBox 400×400) ----------
const PERSOS = {
  // A — « Bouton » : une petite boule ronde, le chapeau à 3 pointes, les oreilles pointues
  A: {
    nom: "Bouton", peau: C.peau,
    face: { ex: 200, ey: 232, er: 30, gap: 42, my: 290, mw: 64 },
    corps(e, id) {
      return `
      <ellipse cx="155" cy="362" rx="34" ry="17" fill="${C.vert}" ${T}/><ellipse cx="245" cy="362" rx="34" ry="17" fill="${C.vert}" ${T}/>
      <path d="M92 222 L34 176 Q60 230 98 252 Z" fill="${C.peau}" ${T}/><path d="M308 222 L366 176 Q340 230 302 252 Z" fill="${C.peau}" ${T}/>
      <clipPath id="b${id}"><circle cx="200" cy="245" r="118"/></clipPath>
      <circle cx="200" cy="245" r="118" fill="${C.peau}"/>
      <g clip-path="url(#b${id})"><path d="M60 336 L90 318 L120 336 L150 318 L180 336 L210 318 L240 336 L270 318 L300 336 L330 318 L360 336 V400 H60Z" fill="${C.vert}" ${T}/>
        <path d="M90 300 l0 0" /><circle cx="200" cy="358" r="9" fill="${C.or}" ${T}/></g>
      <circle cx="200" cy="245" r="118" fill="none" ${T}/>
      <circle cx="${e === "choque" ? 70 : 84}" cy="${e === "mdr" ? 300 : 282}" r="22" fill="${C.peau}" ${T}/><circle cx="${e === "choque" ? 330 : 316}" cy="${e === "mdr" ? 300 : 282}" r="22" fill="${C.peau}" ${T}/>`
    },
    chapeau(e) {
      const raide = e === "choque" ? 1 : 0
      return `
      <path d="M152 150 C 124 ${96 - raide * 30} 74 ${76 - raide * 40} ${34 - raide * 6} ${88 - raide * 40} C 62 ${112 - raide * 30} 80 160 98 184 Z" fill="${C.or}" ${T}/>
      <path d="M248 150 C 276 ${96 - raide * 30} 326 ${76 - raide * 40} ${366 + raide * 6} ${88 - raide * 40} C 338 ${112 - raide * 30} 320 160 302 184 Z" fill="${C.or}" ${T}/>
      <path d="M168 138 C 170 96 180 ${58 - raide * 20} 206 ${26 - raide * 14} C 214 70 226 104 234 138 Z" fill="${C.vert}" ${T}/>
      <path d="M86 188 C 92 118 308 118 314 188 Q 200 150 86 188 Z" fill="${C.vert}" ${T}/>
      <path d="M200 128 C 150 130 100 150 92 182 Q 200 150 200 150 Z" fill="${C.vertFonce}" opacity=".35"/>
      <path d="M84 190 Q 200 150 316 190" fill="none" stroke="${C.trait}" stroke-width="26" stroke-linecap="round"/>
      <path d="M84 190 Q 200 150 316 190" fill="none" stroke="${C.or}" stroke-width="14" stroke-linecap="round"/>
      ${grelot(34 + raide * -6, 88 - raide * 40, 17)}${grelot(366 + raide * 6, 88 - raide * 40, 17)}${grelot(206, 26 - raide * 14, 17)}`
    },
  },
  // B — « Pico » : grosse tête, petit corps, longues oreilles d'elfe, chapeau à 2 pointes qui retombent
  B: {
    nom: "Pico", public: "le Fou", peau: C.peau,
    face: { ex: 200, ey: 200, er: 28, gap: 40, my: 250, mw: 56 },
    corps(e, id) {
      const bras = { choque: -40, mdr: 10, encourageant: -44, concentre: 8 }[e] ?? 0
      const bas = e === "decu" || e === "endormi" // bras qui pendent
      return `
      <path d="M170 360 v-30 h22 v30 Z M208 360 v-30 h22 v30Z" fill="${C.vertFonce}" ${T}/>
      <path d="M150 372 Q150 352 180 356 L198 362 Q178 382 150 372Z M250 372 Q250 352 220 356 L202 362 Q222 382 250 372Z" fill="${C.or}" ${T}/>
      <path d="M152 300 L248 300 L268 340 Q200 356 132 340 Z" fill="${C.vert}" ${T}/>
      <path d="M200 306 l14 18 l-14 18 l-14 -18Z" fill="${C.or}" ${T}/>
      ${[[138, -1], [262, 1]].map(([sx, k]) => {
        const hx = sx + k * (bas ? 14 : bras < -20 ? 62 : 26), hy = bas ? 352 : 284 + bras, qx = sx + k * (bas ? 16 : bras < -20 ? 44 : 18), qy = bas ? 332 : 300 + bras
        return `<path d="M${sx} 312 Q${qx} ${qy} ${hx} ${hy}" fill="none" stroke="${C.trait}" stroke-width="20" stroke-linecap="round"/>
      <path d="M${sx} 312 Q${qx} ${qy} ${hx} ${hy}" fill="none" stroke="${C.vert}" stroke-width="10" stroke-linecap="round"/>
      <circle cx="${hx - k * 2}" cy="${hy - (bas ? -6 : 6)}" r="15" fill="${C.peau}" ${T}/>`
      }).join("")}
      <path d="M140 296 L156 312 L172 296 L188 312 L200 296 L212 312 L228 296 L244 312 L260 296 L246 284 H154Z" fill="${C.or}" ${T}/>
      <path d="M118 196 Q 60 170 22 ${e === "choque" ? 120 : 146} Q 66 226 124 226 Z" fill="${C.peau}" ${T}/>
      <path d="M282 196 Q 340 170 378 ${e === "choque" ? 120 : 146} Q 334 226 276 226 Z" fill="${C.peau}" ${T}/>
      <path d="M112 202 Q 74 188 52 170 Q 80 212 116 216Z" fill="${C.peauOmbre}"/><path d="M288 202 Q 326 188 348 170 Q 320 212 284 216Z" fill="${C.peauOmbre}"/>
      <circle cx="200" cy="196" r="96" fill="${C.peau}" ${T}/>
      <g fill="#d98a5f">${[[146, 236], [156, 244], [140, 246], [254, 236], [244, 244], [260, 246]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3"/>`).join("")}</g>`
    },
    chapeau(e) {
      const h = { choque: -50, decu: 26, endormi: 30, fier: -14 }[e] ?? 0
      return `
      <path d="M118 150 C 90 110 50 ${100 + h} 40 ${150 + h * 1.6} C 30 ${110 + h} 70 70 140 98 Z" fill="${C.vert}" ${T}/>
      <path d="M282 150 C 310 110 350 ${100 + h} 360 ${150 + h * 1.6} C 370 ${110 + h} 330 70 260 98 Z" fill="${C.or}" ${T}/>
      <path d="M108 160 C 110 60 290 60 292 160 Q 200 128 108 160Z" fill="${C.vert}" ${T}/>
      <path d="M200 82 C 250 84 288 110 292 160 Q 246 140 200 138Z" fill="${C.or}" ${T}/>
      <path d="M102 164 L116 146 L132 160 L148 142 L166 156 L184 140 L200 154 L216 140 L234 156 L252 142 L268 160 L284 146 L298 164 Q200 136 102 164Z" fill="${C.orClair}" ${T}/>
      ${grelot(40, 158 + h * 1.6, 17)}${grelot(360, 158 + h * 1.6, 17)}`
    },
  },
  // C — « Gloup » : un lutin vert menthe en forme de poire, un seul grand bonnet doré qui retombe
  C: {
    nom: "Gloup", peau: C.menthe,
    face: { ex: 200, ey: 218, er: 34, gap: 44, my: 276, mw: 60 },
    corps(e, id) {
      const o = e === "choque" ? -26 : 0
      return `
      <path d="M150 372 Q140 352 170 352 L190 360 Q176 384 150 372Z M250 372 Q260 352 230 352 L210 360 Q224 384 250 372Z" fill="${C.or}" ${T}/>
      <path d="M96 214 Q 36 ${180 + o} 18 ${206 + o} Q 44 262 100 262 Z" fill="${C.menthe}" ${T}/>
      <path d="M304 214 Q 364 ${180 + o} 382 ${206 + o} Q 356 262 300 262 Z" fill="${C.menthe}" ${T}/>
      <path d="M92 228 Q 56 214 40 218 Q 64 248 96 248Z" fill="${C.mentheOmbre}"/><path d="M308 228 Q 344 214 360 218 Q 336 248 304 248Z" fill="${C.mentheOmbre}"/>
      <path d="M200 112 C 286 112 320 210 314 282 C 308 346 262 368 200 368 C 138 368 92 346 86 282 C 80 210 114 112 200 112 Z" fill="${C.menthe}" ${T}/>
      <ellipse cx="200" cy="336" rx="60" ry="26" fill="${C.vertClair}" opacity=".6"/>
      <path d="M108 300 Q 200 334 292 300 L 300 318 Q 200 356 100 318 Z" fill="${C.or}" ${T}/>
      ${grelot(150, 334, 11)}${grelot(200, 344, 12)}${grelot(250, 334, 11)}
      <circle cx="${e === "mdr" ? 92 : 84}" cy="${e === "choque" ? 250 : 300}" r="18" fill="${C.menthe}" ${T}/><circle cx="${e === "mdr" ? 308 : 316}" cy="${e === "choque" ? 250 : 300}" r="18" fill="${C.menthe}" ${T}/>`
    },
    chapeau(e) {
      const up = e === "choque"
      const pointe = up ? "C 200 70 214 20 232 -6" : "C 220 40 300 6 336 60"
      const bout = up ? [232, -6] : [336, 74]
      return `
      <path d="M118 150 C 130 90 170 70 ${up ? "196 60" : "210 58"} ${pointe} ${up ? "C 236 50 270 90 282 150" : "C 300 40 250 70 282 150"} Q 200 124 118 150 Z" fill="${C.or}" ${T}/>
      <path d="M148 118 l12 -16 l12 16 l-12 16Z M196 104 l12 -16 l12 16 l-12 16Z M244 116 l12 -16 l12 16 l-12 16Z" fill="${C.vert}" ${T.replace('6"', '4"')}/>
      <path d="M112 156 Q 200 126 288 156" fill="none" stroke="${C.trait}" stroke-width="24" stroke-linecap="round"/>
      <path d="M112 156 Q 200 126 288 156" fill="none" stroke="${C.vert}" stroke-width="12" stroke-linecap="round"/>
      ${grelot(bout[0], bout[1], 20)}`
    },
  },
}

let uid = 0
function perso(k, e, { tete = false } = {}) {
  const p = PERSOS[k], id = ++uid
  let corps = p.corps(e, id)
  if (tete) corps = corps.replace(/<ellipse cx="1[45]5" cy="362"[^>]*\/>/g, "")
  return `<g>${corps}${visage(p.face, e, p.peau)}${p.chapeau(e)}</g>`
}
const svg = (w, h, body, vb = `0 0 ${w} ${h}`) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${body}</svg>`

// ---------- logo : la tête seule, dans une pastille ----------
function logo(k) {
  const p = PERSOS[k]
  const head = { A: "0 20 400 330", B: "0 30 400 300", C: "0 -10 400 320" }[k]
  const [x, y, w, h] = head.split(" ").map(Number)
  const s = 1024 / Math.max(w, h) * 0.95
  const tx = 512 - (x + w / 2) * s, ty = 512 - (y + h / 2) * s + 20
  const clipY = { A: 330, B: 296, C: 300 }[k] // coupe sous le menton
  return svg(1024, 1024, `
    <defs><radialGradient id="pg" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="${C.fond2}"/><stop offset="1" stop-color="${C.fond}"/></radialGradient>
    <clipPath id="cl"><rect x="-200" y="-200" width="800" height="${clipY + 200}"/></clipPath></defs>
    <circle cx="512" cy="512" r="500" fill="url(#pg)"/><circle cx="512" cy="512" r="478" fill="none" stroke="${C.or}" stroke-width="22"/>
    <g transform="translate(${tx} ${ty}) scale(${s})"><g clip-path="url(#cl)">${perso(k, "moqueur", { tete: true })}</g></g>`)
}

// ---------- scène : il surgit à côté de l'échiquier en criant « Par mes grelots ! » ----------
function scene(k) {
  const cases = []
  const X0 = 70, Y0 = 430, S = 74
  const pieces = { "0,0": "♜", "4,0": "♚", "5,0": "♝", "7,0": "♜", "3,4": "♛", "5,1": "♟", "6,1": "♟", "7,1": "♟", "4,3": "♟", "2,2": "♞", "4,7": "♔", "5,5": "♘", "2,4": "♗", "0,6": "♙", "1,6": "♙", "6,6": "♙", "7,7": "♖" }
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    cases.push(`<rect x="${X0 + c * S}" y="${Y0 + r * S}" width="${S}" height="${S}" fill="${(r + c) % 2 ? "#5b8f6e" : "#e9e3cf"}"/>`)
    const pc = pieces[`${c},${r}`]
    if (pc) cases.push(`<text x="${X0 + c * S + S / 2}" y="${Y0 + r * S + S * 0.8}" font-size="${S * 0.86}" text-anchor="middle" fill="${"♜♚♝♛♟♞".includes(pc) ? "#14161b" : "#fffaf0"}" stroke="${"♜♚♝♛♟♞".includes(pc) ? "none" : "#14161b"}" stroke-width="1.5" font-family="Apple Symbols, Segoe UI Symbol, sans-serif">${pc}</text>`)
  }
  const glyphe = (x, y) => `<path d="M${x} ${y} l14 0 M${x + 7} ${y - 7} l0 14" stroke="${C.orClair}" stroke-width="5" stroke-linecap="round"/>`
  return svg(1080, 1080, `
    <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.fond2}"/><stop offset="1" stop-color="${C.fond}"/></linearGradient>
    <radialGradient id="flash" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${C.or}" stop-opacity=".55"/><stop offset="1" stop-color="${C.or}" stop-opacity="0"/></radialGradient></defs>
    <rect width="1080" height="1080" fill="url(#bg)"/>
    <rect x="${X0 - 14}" y="${Y0 - 14}" width="${S * 8 + 28}" height="${S * 8 + 28}" rx="14" fill="#2a1d12"/>
    ${cases.join("")}
    <path d="M${X0 + 3.5 * S} ${Y0 + 4.5 * S} L${X0 + 4.5 * S} ${Y0 + 3.5 * S}" stroke="#ff3b3b" stroke-width="16" stroke-linecap="round" opacity=".85"/>
    <circle cx="800" cy="560" r="300" fill="url(#flash)"/>
    <g stroke="${C.orClair}" stroke-width="8" stroke-linecap="round" opacity=".9">
      <path d="M1000 780 l60 40"/><path d="M1010 700 l66 0"/><path d="M990 860 l44 60"/></g>
    ${glyphe(640, 300)}${glyphe(1010, 330)}${glyphe(690, 860)}
    <g transform="translate(500 290) rotate(-9 200 200) scale(1.45)">${perso(k, "choque")}</g>
    <g transform="rotate(-4 540 170)">
      <path d="M90 70 H 990 Q 1010 70 1010 90 V 250 Q 1010 270 990 270 H 760 L 790 340 L 690 270 H 90 Q 70 270 70 250 V 90 Q 70 70 90 70Z" fill="${C.blanc}" stroke="${C.trait}" stroke-width="10" stroke-linejoin="round"/>
      <text x="540" y="200" text-anchor="middle" font-family="Arial Rounded MT Bold, Avenir Next, Arial Black, sans-serif" font-weight="900" font-size="104" fill="${C.trait}">Par mes grelots !</text>
    </g>`)
}

// ---------- rendu ----------
const FONTS = { loadSystemFonts: true, defaultFontFamily: "Arial Rounded MT Bold" }
function png(nom, contenu, w) {
  writeFileSync(join(SVG, `${nom}.svg`), contenu)
  const r = new Resvg(contenu, { font: FONTS, fitTo: { mode: "width", value: w } })
  writeFileSync(join(OUT, `${nom}.png`), r.render().asPng())
}
const img = (nom, x, y, w) => `<image href="data:image/png;base64,${readFileSync(join(OUT, `${nom}.png`)).toString("base64")}" x="${x}" y="${y}" width="${w}" height="${w}"/>`
const txt = (s, x, y, size, anchor = "start") => `<text x="${x}" y="${y}" font-size="${size}" font-weight="800" font-family="Avenir Next, Arial" fill="${C.trait}" text-anchor="${anchor}">${s}</text>`
const EXPR = { moqueur: "Moqueur", choque: "Choqué", mdr: "Mort de rire" }
const EXPR8 = { ...EXPR, fier: "Fier", decu: "Déçu", concentre: "Concentré", encourageant: "Encourageant", endormi: "Endormi" }
const SEUL = process.argv[2] // « B » : ne refaire que le personnage choisi
for (const k of Object.keys(PERSOS)) {
  if (SEUL && k !== SEUL) continue
  for (const e of Object.keys(k === "B" ? EXPR8 : EXPR)) png(`${k}-${e}`, svg(800, 800, perso(k, e), "-20 -40 440 440"), 800)
  png(`${k}-logo`, logo(k), 1024)
  png(`${k}-scene`, scene(k), 1080)
  const p = PERSOS[k]
  let b = `<rect width="1320" height="1000" fill="#f4f1e8"/>` + txt(`Proposition ${k} · « ${p.nom} »`, 40, 70, 46)
  Object.entries(EXPR).forEach(([e, l], i) => { b += img(`${k}-${e}`, 30 + i * 420, 90, 400) + txt(l, 230 + i * 420, 520, 30, "middle") })
  b += `<clipPath id="r"><rect x="40" y="560" width="420" height="420" rx="18"/></clipPath><g clip-path="url(#r)">${img(`${k}-scene`, 40, 560, 420)}</g>`
  b += txt("Logo / icône (260, 96, 48 et 24 px)", 500, 610, 28)
  b += img(`${k}-logo`, 500, 640, 260) + img(`${k}-logo`, 790, 804, 96) + img(`${k}-logo`, 916, 852, 48) + img(`${k}-logo`, 994, 876, 24)
  png(`${k}-planche`, svg(1320, 1000, b), 1320)
}
// planche des 8 expressions du Fou (code Pico)
{
  let b = `<rect width="1680" height="980" fill="#f4f1e8"/>` + txt("Le Fou · les 8 expressions (code Pico)", 40, 66, 44)
  Object.entries(EXPR8).forEach(([e, l], i) => {
    const x = 20 + (i % 4) * 415, y = 90 + Math.floor(i / 4) * 445
    b += img(`B-${e}`, x, y, 400) + txt(l, x + 200, y + 425, 30, "middle")
  })
  png("B-expressions", svg(1680, 980, b), 1680)
}
// export du Fou (code Pico) pour le site et les vidéos : SVG plein pied + tête seule (pour ≤ 56 px)
if (!SEUL || SEUL === "B") {
  const cibles = [join(ICI, "../../client/public/brand/fou"), join(ICI, "../../videos/public/fou")]
  for (const d of cibles) mkdirSync(d, { recursive: true })
  for (const e of Object.keys(EXPR8)) {
    const plein = svg(420, 420, perso("B", e), "-10 -14 420 420")
    const tete = svg(400, 330, `<defs><clipPath id="t"><rect x="-50" y="-50" width="500" height="352"/></clipPath></defs><g clip-path="url(#t)">${perso("B", e)}</g>`, "0 -26 400 330")
    for (const d of cibles) { writeFileSync(join(d, `${e}.svg`), plein); writeFileSync(join(d, `tete-${e}.svg`), tete) }
  }
}
console.log("ok", OUT)
