// Carnet de pièges : chaque leçon est une carte à collectionner… et un joker à utiliser en partie.
// La carte est gagnée dès la 1re réussite du coup clé (après la leçon). Sa maîtrise monte
// ensuite de 1 à 3 étoiles, une par réussite, un autre jour (révision espacée : 1, 3, 7 jours…).
// Si un joker a servi sur la carte, la réussite suivante ne donne pas d'étoile.
// Gardé dans le navigateur : { "mat-du-berger": { wins: 2, next: "2026-12-09", fails: 1 } }
import { markActive, today } from "./progress.js"
import videos from "./videos.json"
import { peutAcceder } from "./abonnement.js"

const KEY = "trapBook"
export const NEEDED = 3
const GAPS = [1, 3, 7, 14, 30] // jours d'attente après la 1re, 2e, 3e… réussite

export function getBook() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {}
  } catch {
    return {}
  }
}

function saveBook(book) {
  try {
    localStorage.setItem(KEY, JSON.stringify(book))
  } catch {
    // pas de stockage : le carnet ne se remplit pas, la leçon marche quand même
  }
}

export function addDays(day, n) {
  const d = new Date(`${day}T12:00:00`)
  d.setDate(d.getDate() + n)
  return d.toLocaleDateString("sv-SE")
}

export const RARITY = { 1: "commun", 2: "rare", 3: "legendaire" }

// État d'une carte pour l'affichage
export function cardState(entry) {
  const wins = entry?.wins ?? 0
  return {
    wins: Math.min(wins, NEEDED),
    etoiles: Math.min(wins, NEEDED),
    started: !!entry,
    earned: wins >= 1,
    maitrisee: wins >= NEEDED,
    due: !!entry && wins > 0 && entry.next <= today(),
    next: entry?.next ?? null,
  }
}

// Une tentative sur le coup clé. ok = trouvé du premier coup, sans indice.
// Renvoie ce qui s'est passé, pour le message affiché au joueur.
// La carte est-elle utilisable avec l'offre actuelle ? (Gratuit : les 3 premières du carnet)
export const carteOuverte = (id, book = getBook()) => peutAcceder("cartesCarnet", { id, ids: Object.keys(book) })

export function recordAttempt(id, ok) {
  const book = getBook()
  // Carnet plein (ou carte verrouillée) : rien n'est enregistré, l'écran montre le mur payant
  if (!carteOuverte(id, book)) return { ok, full: true, wins: 0 }
  const e = { wins: 0, fails: 0, ...book[id] }
  markActive()
  let counted = false
  if (!ok) {
    e.fails++
    if (!e.next || e.next > today()) e.next = today()
  } else if (e.aide && e.wins > 0) {
    // un joker a aidé sur cette carte : pas d'étoile cette fois, on revoit demain
    e.aide = false
    e.next = addDays(today(), 1)
  } else if (!e.next || e.next <= today() || e.wins === 0) {
    e.aide = false
    e.wins++
    e.next = addDays(today(), GAPS[Math.min(e.wins - 1, GAPS.length - 1)])
    counted = true
  }
  book[id] = e
  saveBook(book)
  return { ok, counted, wins: Math.min(e.wins, NEEDED), earned: e.wins >= 1, maitrisee: e.wins >= NEEDED, justEarned: counted && e.wins === 1, next: e.next }
}

export function dueIds() {
  const book = getBook()
  return Object.keys(book).filter((id) => cardState(book[id]).due && carteOuverte(id, book))
}

// Le demi-coup du « À toi de jouer » de la vidéo (sinon : le coup qui suit l'erreur)
export function keyPly(lesson) {
  const q = videos[lesson.id]?.q?.[0]
  if (q) return q[0]
  return Math.min((lesson.erreur ?? 0) + 1, lesson.coups.length - 1)
}

export function niceDate(day) {
  if (day === today()) return "aujourd'hui"
  if (day === addDays(today(), 1)) return "demain"
  return new Date(`${day}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })
}
