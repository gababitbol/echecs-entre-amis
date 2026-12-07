// Ajoute aux positions d'examen des puzzles de la base Lichess (domaine public, CC0 : database.lichess.org).
//   node scripts/puzzles-lichess.mjs <choisis.json>
// choisis.json = { "1": [{ id, fen, moves, themes }], ... } (40 puzzles par ceinture, choisis par classement et par thème).
// Un puzzle Lichess part de la position AVANT le coup adverse : on joue ce coup, puis la réponse attendue est le
// 1er coup de la solution (Lichess garantit qu'il est le seul qui gagne).
import fs from "node:fs"
import path from "node:path"
import { Chess } from "chess.js"

const src = process.argv[2]
if (!src) throw new Error("usage : node scripts/puzzles-lichess.mjs <choisis.json>")
const OUT = path.join(path.dirname(new URL(import.meta.url).pathname), "../src/ceintures/positions.json")
const MOTIFS = { fork: "fourchette", pin: "clouage", skewer: "enfilade", doubleAttack: "attaque-double", discoveredAttack: "decouverte", sacrifice: "sacrifice", hangingPiece: "piece-en-prise", trappedPiece: "piece-piegee", deflection: "deviation", attraction: "attraction", clearance: "degagement", kingsideAttack: "attaque-du-roque", quietMove: "coup-calme" }
const choisis = JSON.parse(fs.readFileSync(src, "utf8"))
const anciennes = JSON.parse(fs.readFileSync(OUT, "utf8")).filter((p) => !p.lichess)
const nouvelles = []
for (const [n, liste] of Object.entries(choisis)) {
  for (const z of liste) {
    if (!/^[a-zA-Z0-9]{5,8}$/.test(z.id) || !Array.isArray(z.moves) || z.moves.length < 2) continue
    const g = new Chess(z.fen)
    const uci = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })
    try { g.move(uci(z.moves[0])) } catch { continue }
    const fen = g.fen()
    let m
    try { m = new Chess(fen).move(uci(z.moves[1])) } catch { continue }
    const mate = z.themes.find((t) => /^mateIn\d$/.test(t))
    nouvelles.push({
      n: Number(n), lichess: z.id, fen, uci: z.moves[1], san: m.san,
      motifs: z.themes.map((t) => MOTIFS[t]).filter(Boolean),
      mat: mate ? Number(mate.slice(6)) : t1(z.themes),
    })
  }
}
function t1(themes) { return themes.includes("mate") && themes.includes("oneMove") ? 1 : null }
fs.writeFileSync(OUT, JSON.stringify([...anciennes, ...nouvelles], null, 1))
const par = {}
for (const p of [...anciennes, ...nouvelles]) par[p.n] = (par[p.n] ?? 0) + 1
console.log(`${nouvelles.length} puzzles Lichess ajoutés ; positions par ceinture :`, par)
