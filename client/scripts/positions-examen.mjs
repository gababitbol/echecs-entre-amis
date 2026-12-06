// Fabrique les positions d'examen des ceintures (client/src/ceintures/positions.json).
// Candidates : chaque coup gagnant des leçons d'une ceinture (après l'erreur adverse).
// Vérification : Stockfish (dans Chrome, le même moteur que le site) en MultiPV 2 ; on ne garde
// que les positions avec UNE seule bonne réponse (le 2e meilleur coup est nettement moins bon).
// Lancer le site sur http://localhost:3001, puis : node client/scripts/positions-examen.mjs
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { Chess } from "chess.js"
import { CEINTURES_LECONS } from "./_ceintures-lecons.mjs"
import { motifsDuCoup } from "../src/tactique.js"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const { chromium } = await import(path.join(ROOT, "../audit/tools/node_modules/playwright/index.mjs"))
const cands = []
for (const [n, ids] of Object.entries(CEINTURES_LECONS)) {
  for (const id of ids) {
    const l = JSON.parse(fs.readFileSync(path.join(ROOT, "src/lessons", `${id}.json`), "utf8"))
    const moi = l.couleur === "blancs" ? "w" : "b"
    const g = new Chess()
    l.coups.forEach((san, i) => {
      const fen = g.fen()
      const m = g.move(san)
      if (m.color !== moi || i <= (l.erreur ?? -1)) return
      const uci = m.from + m.to + (m.promotion ?? "")
      cands.push({ n: Number(n), lecon: id, nom: l.nom, fen, uci, san: m.san, motifs: motifsDuCoup(fen, uci), coup: i })
    })
  }
}
console.log(cands.length, "candidates")
const browser = await chromium.launch({ channel: "chrome" })
const page = await browser.newPage()
await page.goto("http://localhost:3001/aide")
const res = await page.evaluate(async (cands) => {
  const w = new Worker("/stockfish/stockfish-19-lite-single.js")
  const send = (s) => w.postMessage(s)
  send("uci"); send("setoption name MultiPV value 2"); send("setoption name Hash value 32")
  const run = (fen) => new Promise((ok) => {
    const lignes = {}
    w.onmessage = (e) => {
      const t = String(e.data)
      const m = / multipv (\d) .*?score (cp|mate) (-?\d+).* pv (\S+)/.exec(t)
      if (t.startsWith("info") && m) lignes[m[1]] = { type: m[2], v: +m[3], move: m[4] }
      if (t.startsWith("bestmove")) ok(lignes)
    }
    send(`position fen ${fen}`); send("go depth 16")
  })
  const val = (x) => (!x ? -99999 : x.type === "mate" ? (x.v > 0 ? 100000 - x.v : -100000 - x.v) : x.v)
  const out = []
  for (const c of cands) {
    const l = await run(c.fen)
    const b1 = l["1"], b2 = l["2"]
    const ok = b1 && b1.move === c.uci && (val(b1) - val(b2) >= 150 || (b1.type === "mate" && b1.v > 0 && !(b2?.type === "mate" && b2.v > 0)))
    out.push({ ...c, ok, best: b1?.move, eval1: b1, eval2: b2 })
  }
  return out
}, cands)
await browser.close()
const gardees = res.filter((r) => r.ok).map(({ n, lecon, nom, fen, uci, san, motifs, eval1 }) => ({ n, lecon, nom, fen, uci, san, motifs, mat: eval1.type === "mate" ? eval1.v : null }))
fs.writeFileSync(path.join(ROOT, "src/ceintures/positions.json"), JSON.stringify(gardees, null, 1))
const parN = {}
for (const g of gardees) parN[g.n] = (parN[g.n] ?? 0) + 1
console.log("gardées", gardees.length, "/", res.length, parN)
