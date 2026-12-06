// Carnet de pièges : chaque leçon est une carte à collectionner.
// Une carte est gagnée après 3 réussites du coup clé, à quelques jours d'écart
// (révision espacée : 1 jour, puis 3 jours, puis 7). Ensuite, révisions d'entretien.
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
    started: !!entry,
    earned: wins >= NEEDED,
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
  } else if (!e.next || e.next <= today() || e.wins === 0) {
    e.wins++
    e.next = addDays(today(), GAPS[Math.min(e.wins - 1, GAPS.length - 1)])
    counted = true
  }
  book[id] = e
  saveBook(book)
  return { ok, counted, wins: Math.min(e.wins, NEEDED), earned: e.wins >= NEEDED, justEarned: counted && e.wins === NEEDED, next: e.next }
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
