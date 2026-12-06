// Le Club Fou du Roi : 2 vidéos gratuites par jour, le Club débloque tout.
// Tant que le vrai paiement n'est pas branché, l'abonnement est en « mode test » :
// aucun argent n'est prélevé, l'abonnement est gardé dans ce navigateur.
import { today } from "./progress.js"

export const FREE_PER_DAY = 2
export const FREE_FIRST_DAY = 5 // le tout premier jour, on en laisse plus pour découvrir

// Jour de la toute première visite (enregistré une seule fois)
function firstDay() {
  let d = read("firstDay", null)
  if (!d) { d = today(); write("firstDay", d) }
  return d
}
// Nombre de vidéos gratuites aujourd'hui : 5 le premier jour, puis 2
export const freePerDay = () => (firstDay() === today() ? FREE_FIRST_DAY : FREE_PER_DAY)
export const PRICES = { mois: { label: "Mensuel", price: "4,99 €", per: "par mois" }, an: { label: "Annuel", price: "39 €", per: "par an", note: "soit 3,25 € par mois" } }
export const TRIAL_DAYS = 7

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch { /* rien */ } }
const changed = () => window.dispatchEvent(new Event("club:change"))

// { plan: "mois" | "an", since: "AAAA-MM-JJ", trialEnds: "AAAA-MM-JJ", test: true }
export function getClub() {
  return read("club", null)
}

export function isClub() {
  return !!getClub()
}

export function joinClubTest(plan) {
  const d = new Date()
  d.setDate(d.getDate() + TRIAL_DAYS)
  write("club", { plan, since: today(), trialEnds: d.toLocaleDateString("sv-SE"), test: true })
  changed()
}

export function leaveClub() {
  write("club", null)
  changed()
}

// Vidéos gratuites du jour (le compteur repart à zéro chaque jour)
function views() {
  const v = read("freeViews", null)
  return v && v.day === today() ? v : { day: today(), ids: [] }
}

export function canWatch(id) {
  if (isClub()) return true
  const v = views()
  return v.ids.includes(id) || v.ids.length < freePerDay()
}

export function countView(id) {
  if (isClub()) return
  const v = views()
  if (!v.ids.includes(id)) {
    v.ids.push(id)
    write("freeViews", v)
  }
}

export function freeLeft() {
  return Math.max(0, freePerDay() - views().ids.length)
}

export function niceDay(day) {
  return day ? new Date(`${day}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "—"
}
