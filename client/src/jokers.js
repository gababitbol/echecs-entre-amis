// LES JOKERS : chaque carte gagnée dans le carnet devient un joker à utiliser en partie.
// Jokers par jour selon l'offre (abonnements.config.js → DROITS.jokersParJour), remis à zéro
// à minuit, heure de Paris. 1 joker = l'aide complète sur une position (3 niveaux, un par toucher).
import { Chess } from "chess.js"
import { limite, offreQuiDebloque } from "./abonnement.js"
import { getBook, cardState, carteOuverte, keyPly } from "./trapbook.js"
import { motifsDuCoup } from "./tactique.js"
import { lessons } from "./lessons/index.js"

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* plein */ } }
export const jourParis = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" })

export const PHRASE_CARNET = "Chaque piège que tu apprends devient un joker. En partie, il te souffle le bon coup."

export function jokersDuJour() {
  const max = limite("jokersParJour") ?? 0
  const c = read("jokers", null)
  const used = c && c.day === jourParis() ? c.used : 0
  return { max, used, restants: max === Infinity ? Infinity : Math.max(0, max - used) }
}
export function utiliserJoker() {
  const j = jokersDuJour()
  if (j.restants <= 0) return false
  write("jokers", { day: jourParis(), used: j.used + 1 })
  dispatchEvent(new Event("jokers:change"))
  return true
}
export const offrePlusDeJokers = () => offreQuiDebloque("jokersParJour", { nombre: jokersDuJour().used })

// Joker utilisé sur une carte : sa maîtrise montera moins vite (voir recordAttempt)
export function marquerAide(id) {
  const book = getBook()
  if (!book[id]) return
  book[id].aide = true
  write("trapBook", book)
}

// Mes cartes utilisables (gagnées et ouvertes avec mon offre)
export function mesCartes(book = getBook()) {
  return lessons.filter((l) => cardState(book[l.id]).earned && carteOuverte(l.id, book))
}

// Position juste avant le coup clé de chaque piège (sans les compteurs de coups : les transpositions comptent)
const pos = (fen) => fen.split(" ").slice(0, 4).join(" ")
let cles = null
function clesDesPieges() {
  if (cles) return cles
  cles = new Map()
  for (const l of lessons) {
    try {
      const g = new Chess()
      const k = keyPly(l)
      for (const san of l.coups.slice(0, k)) g.move(san)
      cles.set(pos(g.fen()), l)
    } catch { /* leçon mal formée : on l'ignore */ }
  }
  return cles
}

// Le piège d'une de mes cartes est-il sur l'échiquier ? (c'est à moi de jouer le coup clé)
export function carteDuPiege(fen, me) {
  const l = clesDesPieges().get(pos(fen))
  if (!l || (l.couleur === "blancs" ? "w" : "b") !== me) return null
  return mesCartes().find((c) => c.id === l.id) ?? null
}

// Une occasion tactique (Stockfish : +200 ou un mat) → la carte de mon carnet au même motif
export function motifDuGain(gain, mat) {
  if (mat) return "mat"
  if (gain >= 800) return "gain-dame"
  if (gain >= 300) return "gain-piece"
  return "gain-materiel"
}
export function carteDuMotif(motif) {
  const cartes = mesCartes()
  return cartes.find((c) => c.fin === motif) ?? (motif.startsWith("gain") ? cartes.find((c) => c.fin?.startsWith("gain")) : null) ?? null
}

// Motifs tactiques de chaque carte : ceux des coups gagnants de la leçon (calculés une fois)
const motifsCartes = new Map()
export function motifsDeLaCarte(l) {
  if (motifsCartes.has(l.id)) return motifsCartes.get(l.id)
  const set = new Set()
  try {
    const me = l.couleur === "blancs" ? "w" : "b"
    const g = new Chess()
    l.coups.forEach((san, i) => {
      const fen = g.fen()
      const m = g.move(san)
      if (m.color === me && i >= (l.erreur ?? 0)) for (const x of motifsDuCoup(fen, m.from + m.to + (m.promotion ?? ""))) set.add(x)
    })
  } catch { /* leçon mal formée */ }
  motifsCartes.set(l.id, set)
  return set
}

// Une occasion tactique : Stockfish voit un coup gagnant (uci). On cherche d'abord une carte au même
// motif (fourchette, clouage, mat du couloir, attaque double), puis on retombe sur le type de gain.
export function carteDuCoup(fen, uci, gain, mat) {
  const cartes = mesCartes()
  for (const motif of motifsDuCoup(fen, uci)) {
    const c = cartes.find((x) => motifsDeLaCarte(x).has(motif))
    if (c) return c
  }
  return carteDuMotif(motifDuGain(gain, mat))
}
