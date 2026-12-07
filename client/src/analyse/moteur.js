// Fait noter les positions par Stockfish (dans le navigateur, worker de engine.js), partie par partie.
// Les notes de chaque partie sont gardées dans IndexedDB : si l'onglet se ferme, on reprend là où on était.
import { Chess } from "chess.js"
import { analyse } from "../engine.js"
import { positions, positionsANoter, notesDepuisLichess, coupsDuJoueur } from "./calcul.js"

export const PROFONDEUR = 10 // réglable : 12 pour plus de justesse, 8 pour aller plus vite

// ---------- petit coffre IndexedDB ----------
let base = null
function ouvrir() {
  if (base) return base
  base = new Promise((ok, ko) => {
    const r = indexedDB.open("fou-analyse", 1)
    r.onupgradeneeded = () => r.result.createObjectStore("kv")
    r.onsuccess = () => ok(r.result)
    r.onerror = () => ko(r.error)
  })
  return base
}
export async function lire(cle) {
  try {
    const db = await ouvrir()
    return await new Promise((ok) => { const q = db.transaction("kv").objectStore("kv").get(cle); q.onsuccess = () => ok(q.result ?? null); q.onerror = () => ok(null) })
  } catch { return null }
}
export async function ecrire(cle, valeur) {
  try {
    const db = await ouvrir()
    await new Promise((ok) => { const t = db.transaction("kv", "readwrite"); t.objectStore("kv").put(valeur, cle); t.oncomplete = ok; t.onerror = ok })
  } catch { /* stockage plein ou privé : tant pis, on recalculera */ }
}

// Note d'une position, vue des blancs : { cp } ou { mate }, + meilleur coup
async function noter(fen, profondeur) {
  const g = new Chess(fen)
  const blancs = g.turn() === "w"
  if (g.isCheckmate()) return { cp: blancs ? -1000 : 1000, mate: blancs ? -1 : 1, best: null }
  if (g.isGameOver()) return { cp: 0, best: null }
  const r = await analyse(fen, { depth: profondeur })
  const signe = blancs ? 1 : -1
  return r.mate != null ? { mate: r.mate * signe, best: r.move } : { cp: (r.cp ?? 0) * signe, best: r.move }
}

// parties → [{ partie, coups }] ; onProgres(fait, total) ; arret() → true pour tout arrêter
export async function analyserParties(parties, { profondeur = PROFONDEUR, onProgres, arret } = {}) {
  const out = []
  for (const [k, partie] of parties.entries()) {
    if (arret?.()) break
    const pos = positions(partie)
    const cle = `${partie.site}:${partie.id}:${partie.couleur}:${profondeur}` // la couleur choisit les coups enrichis
    let notes = await lire(cle)
    if (!notes) {
      const lichess = notesDepuisLichess(partie.evals, pos.length - 1)
      notes = lichess ? lichess.map((n) => (n ? { ...n } : null)) : new Array(pos.length).fill(null)
      for (const i of positionsANoter(partie, pos, lichess)) {
        if (arret?.()) return out
        const n = await noter(pos[i].fen, profondeur)
        // avec Lichess, on garde sa note (plus profonde) et on ajoute juste le meilleur coup
        notes[i] = lichess?.[i] ? { ...lichess[i], best: n.best } : n
      }
      await ecrire(cle, notes)
    }
    out.push({ partie, coups: coupsDuJoueur(partie, pos, notes) })
    onProgres?.(k + 1, parties.length)
  }
  return out
}
