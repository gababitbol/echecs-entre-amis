// Détecteurs de motifs tactiques (purs, sans écran : testables à part).
// Servent aux jokers (« ce coup gagnant ressemble à ta carte Fourchette ») et serviront
// à l'analyse des parties (PLAN-analyse-parties.md, détecteur 3 « fourchettes subies »).
//   motifsDuCoup(fen, uci) → ["mat-du-couloir", "mat", "fourchette", "clouage", "attaque-double"] (ceux qui s'appliquent)
import { Chess } from "chess.js"

export const VALEUR = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 }
export const NOMS_MOTIFS = {
  "mat-du-couloir": "Mat du couloir",
  mat: "Mat",
  fourchette: "Fourchette",
  clouage: "Clouage",
  "attaque-double": "Attaque double",
}
const FILES = "abcdefgh"
const sq = (f, r) => (f >= 0 && f < 8 && r >= 1 && r <= 8 ? FILES[f] + r : null)
const fr = (s) => [FILES.indexOf(s[0]), Number(s[1])]

// Cases attaquées par la pièce posée sur `from` (en tenant compte des pièces qui bloquent)
export function casesAttaquees(g, from) {
  const p = g.get(from)
  if (!p) return []
  const [f, r] = fr(from)
  const out = []
  const ray = (df, dr) => {
    for (let k = 1; k < 8; k++) {
      const s = sq(f + df * k, r + dr * k)
      if (!s) break
      out.push(s)
      if (g.get(s)) break
    }
  }
  const pas = (list) => { for (const [df, dr] of list) { const s = sq(f + df, r + dr); if (s) out.push(s) } }
  if (p.type === "p") pas(p.color === "w" ? [[-1, 1], [1, 1]] : [[-1, -1], [1, -1]])
  if (p.type === "n") pas([[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]])
  if (p.type === "k") pas([[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]])
  if (p.type === "b" || p.type === "q") for (const d of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) ray(...d)
  if (p.type === "r" || p.type === "q") for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ray(...d)
  return out
}

// Cibles qui comptent : le roi (échec), une pièce plus chère que l'attaquant, ou une pièce sans défense
function cibles(g, from, eux) {
  const att = g.get(from)
  return casesAttaquees(g, from).filter((s) => {
    const c = g.get(s)
    if (!c || c.color !== eux || c.type === "p") return false
    if (c.type === "k") return true
    return VALEUR[c.type] > VALEUR[att.type] || !g.isAttacked(s, eux)
  })
}

// Une pièce adverse clouée par la pièce en `from` : derrière elle (sur la même ligne), son roi ou sa dame
function cloue(g, from, eux) {
  const p = g.get(from)
  if (!p || !"brq".includes(p.type)) return null
  const dirs = []
  if (p.type !== "r") dirs.push([1, 1], [1, -1], [-1, 1], [-1, -1])
  if (p.type !== "b") dirs.push([1, 0], [-1, 0], [0, 1], [0, -1])
  const [f, r] = fr(from)
  for (const [df, dr] of dirs) {
    let premier = null
    for (let k = 1; k < 8; k++) {
      const s = sq(f + df * k, r + dr * k)
      if (!s) break
      const c = g.get(s)
      if (!c) continue
      if (c.color !== eux) break
      if (!premier) { premier = { s, c }; continue }
      // derrière : le roi (clouage absolu) ou une pièce plus chère que la pièce clouée
      if ((c.type === "k" || VALEUR[c.type] > VALEUR[premier.c.type]) && premier.c.type !== "k") return premier.s
      break
    }
  }
  return null
}

// Mat du couloir : mat par une tour ou une dame sur la dernière rangée, le roi muré par ses propres pièces
function matDuCouloir(g, to) {
  if (!g.isCheckmate()) return false
  const p = g.get(to)
  if (!p || !"rq".includes(p.type)) return false
  const eux = p.color === "w" ? "b" : "w"
  const fond = eux === "w" ? 1 : 8
  if (Number(to[1]) !== fond) return false
  let roi = null
  for (const rang of g.board()) for (const c of rang) if (c?.type === "k" && c.color === eux) roi = c.square
  if (!roi || Number(roi[1]) !== fond) return false
  const [f] = fr(roi)
  const devant = fond === 1 ? 2 : 7
  // les cases devant le roi sont occupées par ses propres pièces
  return [f - 1, f, f + 1].map((x) => sq(x, devant)).filter(Boolean).every((s) => g.get(s)?.color === eux)
}

export function motifsDuCoup(fen, uci) {
  if (!uci || uci.length < 4) return []
  const g = new Chess(fen)
  const moi = g.turn()
  const eux = moi === "w" ? "b" : "w"
  const avant = new Set()
  for (const rang of g.board()) for (const c of rang) if (c?.color === moi) for (const s of cibles(g, c.square, eux)) avant.add(s)
  let m
  try { m = g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }) } catch { return [] }
  const out = []
  if (g.isCheckmate()) out.push(matDuCouloir(g, m.to) ? "mat-du-couloir" : "mat")
  // fourchette : la pièce jouée attaque 2 cibles (ou plus) en même temps
  if (cibles(g, m.to, eux).length >= 2) out.push("fourchette")
  if (cloue(g, m.to, eux)) out.push("clouage")
  // attaque double : 2 pièces différentes créent chacune une nouvelle menace (ex. attaque à la découverte)
  if (!out.includes("fourchette")) {
    const nouvelles = new Set()
    for (const rang of g.board()) for (const c of rang) {
      if (c?.color !== moi) continue
      if (cibles(g, c.square, eux).some((s) => !avant.has(s))) nouvelles.add(c.square)
    }
    if (nouvelles.size >= 2) out.push("attaque-double")
  }
  return out
}
