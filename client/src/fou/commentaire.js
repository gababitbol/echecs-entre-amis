// Ce que le Fou remarque après un coup du joueur (pur, sans écran : testable à part).
// Les notes viennent de Stockfish (engine.js → analyse), vues du côté du joueur.
import { Chess } from "chess.js"

export const VALEUR = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
export const enCp = (r) => (r.mate != null ? (r.mate > 0 ? 10000 - r.mate * 100 : -10000 - r.mate * 100) : r.cp ?? 0)

// Une pièce à moi (cavalier ou plus) attaquée et pas défendue ?
export function pieceEnPrise(g, me) {
  const bot = me === "w" ? "b" : "w"
  let pire = null
  for (const rang of g.board()) for (const c of rang) {
    if (!c || c.color !== me || VALEUR[c.type] < 3) continue
    if (g.isAttacked(c.square, bot) && !g.isAttacked(c.square, me) && (!pire || VALEUR[c.type] > VALEUR[pire.type])) pire = c
  }
  return pire
}

// avant / apres : { cp, mat (mat en N pour moi, avant mon coup), best (meilleur coup UCI) } ou undefined.
// deja : situations déjà dites dans la partie (roque, dameTot : une seule fois).
export function remarquer({ fenApres, coup, me, numero, avant, apres, deja }) {
  const g = new Chess(fenApres)
  if (g.isGameOver()) return null
  if (avant && apres) {
    if (avant.mat === 1) return { situation: "matRate" }
    if (avant.cp - apres.cp >= 300 && avant.cp > -600) return { situation: "gaffe" }
  }
  const prise = pieceEnPrise(g, me)
  if (prise && (!avant || !apres || avant.cp - apres.cp >= 150)) return { situation: "enPrise", piece: prise.type }
  const uci = coup.from + coup.to + (coup.promotion ?? "")
  if (avant && apres && avant.best === uci && apres.cp >= 150 && (VALEUR[coup.captured] >= 3 || coup.san.includes("+"))) return { situation: "beauCoup" }
  if (coup.piece === "q" && numero <= 4 && !deja.has("dameTot")) return { situation: "dameTot" }
  if (numero >= 10 && !deja.has("roque")) {
    const roi = me === "w" ? "e1" : "e8"
    const p = g.get(roi)
    const droits = fenApres.split(" ")[2]
    const peut = me === "w" ? /[KQ]/.test(droits) : /[kq]/.test(droits)
    if (p?.type === "k" && p.color === me && peut) return { situation: "roque" }
  }
  return null
}
