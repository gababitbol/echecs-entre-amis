// Défis du jour : puzzles Lichess (domaine public) → images 1080x1350 + defis.json
import { readFileSync, writeFileSync } from "fs"
import { createRequire } from "module"
const req = createRequire("/Users/gabrielabitbol/VS/echecs/client/package.json")
const { Chess } = req("chess.js")
const { Resvg } = req(process.env.RESVG_DIR + "/node_modules/@resvg/resvg-js")
const S = "/private/tmp/claude-501/s/974571102404/scratchpad/"
const E = "/Users/gabrielabitbol/VS/echecs/"
const exam = new Set(JSON.parse(readFileSync(E + "client/src/ceintures/positions.json")).map(p => p.fen.split(" ").slice(0, 4).join(" ")))
const rows = readFileSync(S + "cand.csv", "utf8").trim().split("\n").map(l => l.split(","))
// rotation de thèmes, du plus simple au plus riche
const ROT = ["mateIn1", "fork", "mateIn2", "hangingPiece", "pin", "mateIn2", "discoveredAttack", "skewer", "mateIn1", "fork", "mateIn2", "deflection", "attraction", "mateIn2"]
const N = Number(process.argv[2] || 39)
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const used = new Set(), out = []
for (let i = 0; out.length < N; i++) {
  const th = ROT[i % ROT.length]
  const pool = rows.filter(r => r[7].split(" ").includes(th) && !used.has(r[0]) && r[2].split(" ").length <= 4 && !exam.has(r[1].split(" ").slice(0, 4).join(" ")))
  const r = pool[Math.floor(rnd() * pool.length)]; used.add(r[0])
  const g = new Chess(r[1]); const mv = r[2].split(" ")
  g.move({ from: mv[0].slice(0, 2), to: mv[0].slice(2, 4), promotion: mv[0][4] })
  const fen = g.fen(), trait = g.turn() === "w" ? "blancs" : "noirs"
  const sol = new Chess(fen).move({ from: mv[1].slice(0, 2), to: mv[1].slice(2, 4), promotion: mv[1][4] }).san
  out.push({ n: out.length + 1, id: r[0], rating: +r[3], themes: r[7], fen, trait, solution: sol, url: r[8] })
}
const piece = (c) => readFileSync(E + `videos/public/pieces/${c}.svg`, "base64")
function svg(p) {
  const g = new Chess(p.fen), flip = p.trait === "noirs"
  const X = 90, Y = 250, Q = 112.5
  let b = ""
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const file = flip ? 7 - c : c, rank = flip ? r : 7 - r
    b += `<rect x="${X + c * Q}" y="${Y + r * Q}" width="${Q}" height="${Q}" fill="${(r + c) % 2 ? "#6e9a54" : "#eeeed2"}"/>`
    const sq = "abcdefgh"[file] + (rank + 1), pc = g.get(sq)
    if (pc) b += `<image href="data:image/svg+xml;base64,${piece(pc.color + pc.type.toUpperCase())}" x="${X + c * Q}" y="${Y + r * Q}" width="${Q}" height="${Q}"/>`
    if (c === 0) b += `<text x="${X + 5}" y="${Y + r * Q + 22}" font-size="20" font-weight="700" fill="${(r + c) % 2 ? "#eeeed2" : "#6e9a54"}" font-family="Avenir Next">${rank + 1}</text>`
    if (r === 7) b += `<text x="${X + c * Q + Q - 18}" y="${Y + 8 * Q - 8}" font-size="20" font-weight="700" fill="${(r + c) % 2 ? "#eeeed2" : "#6e9a54"}" font-family="Avenir Next">${"abcdefgh"[file]}</text>`
  }
  const tete = readFileSync(E + "client/public/brand/fou/tete-concentre.svg", "base64")
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b3328"/><stop offset="1" stop-color="#0f1f19"/></linearGradient></defs>
  <rect width="1080" height="1350" fill="url(#bg)"/>
  <image href="data:image/svg+xml;base64,${tete}" x="60" y="40" width="170" height="170"/>
  <text x="250" y="118" font-size="72" font-weight="900" fill="#ffc629" font-family="Avenir Next">Défi du jour</text>
  <text x="252" y="186" font-size="46" font-weight="700" fill="#ffffff" font-family="Avenir Next">Les ${p.trait} jouent et gagnent</text>
  <rect x="${X - 12}" y="${Y - 12}" width="${8 * Q + 24}" height="${8 * Q + 24}" rx="16" fill="#0a1510"/>
  ${b}
  <rect x="90" y="1194" width="900" height="120" rx="30" fill="#ffc629"/>
  <text x="540" y="1252" text-anchor="middle" font-size="54" font-weight="900" fill="#14161b" font-family="Avenir Next">Trouve le coup gagnant</text>
  <text x="540" y="1296" text-anchor="middle" font-size="32" font-weight="600" fill="#14161b" font-family="Avenir Next">Écris ton coup en commentaire · @fouduroi.echecs</text>
</svg>`
}
for (const p of out) {
  const png = new Resvg(svg(p), { font: { loadSystemFonts: true } }).render().asPng()
  writeFileSync(S + `defis/defi-${String(p.n).padStart(2, "0")}.png`, png)
}
writeFileSync(S + "defis/defis.json", JSON.stringify(out, null, 1))
console.log(out.map(p => `${p.n} ${p.id} ${p.rating} ${p.trait} ${p.solution} ${p.themes}`).join("\n"))
