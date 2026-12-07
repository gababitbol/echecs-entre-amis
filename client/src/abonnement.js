// L'offre de l'utilisateur et LA fonction centrale peutAcceder().
// Aucune autre partie du code ne lit les droits directement : tout passe par ici.
//
// Tant que Stripe n'est pas branché, l'offre est en « mode test » : un interrupteur
// (Moi → Abonnement) choisit Gratuit / Élève / Club / Maître ; rien n'est prélevé.
// À FAIRE avec Stripe et les comptes : les droits sensibles (analyse complète, IA,
// examens) seront vérifiés côté serveur ; ici, c'est seulement l'affichage.
import { DROITS, OFFRES, ORDRE, ESSAI_JOURS, VIDEOS_GRATUITES } from "./abonnements.config.js"
import { today } from "./progress.js"

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch { /* rien */ } }
const changed = () => typeof window !== "undefined" && window.dispatchEvent(new Event("club:change"))

// ---------- Mode test caché ----------
// Sur le site public, le mode test des abonnements est invisible : seule l'adresse secrète
// ?test=grelots l'ouvre (mémorisé sur cet appareil) ; ?test=off le referme. Toujours ouvert en local.
const SECRET_TEST = "grelots"
if (typeof location !== "undefined") {
  const t = new URLSearchParams(location.search).get("test")
  if (t === SECRET_TEST) write("modeTest", true)
  else if (t === "off") write("modeTest", null)
}
export const modeTest = () =>
  (typeof location !== "undefined" && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) || read("modeTest", false) === true

// ---------- L'offre ----------
// { id: "eleve" | "club" | "maitre", cycle: "mois" | "an", since, trialEnds?, test: true }
export function getAbonnement() {
  const a = read("abonnement", null)
  if (a?.test && !modeTest()) return null // une offre simulée ne compte qu'en mode test
  if (a) return a
  // Ancien format (avant les 4 offres) : { plan: "mois" | "an", … } = Club
  const old = read("club", null)
  if (old) {
    const migr = { id: "club", cycle: old.plan === "an" ? "an" : "mois", since: old.since, trialEnds: old.trialEnds, test: true }
    write("abonnement", migr)
    write("club", null)
    return modeTest() ? migr : null
  }
  return null
}

export const offreActuelle = () => getAbonnement()?.id ?? "gratuit"

export function choisirOffreTest(id, cycle = "mois") {
  if (!modeTest() && id !== "gratuit") return
  if (!OFFRES[id] || id === "gratuit") { write("abonnement", null); changed(); return }
  let trialEnds = null
  if (OFFRES[id].essai) {
    const d = new Date()
    d.setDate(d.getDate() + ESSAI_JOURS)
    trialEnds = d.toLocaleDateString("sv-SE")
  }
  write("abonnement", { id, cycle, since: today(), trialEnds, test: true })
  changed()
}

export const arreterAbonnement = () => choisirOffreTest("gratuit")

// ---------- Vidéos gratuites du jour ----------
function premierJour() {
  let d = read("firstDay", null)
  if (!d) { d = today(); write("firstDay", d) }
  return d
}
export const videosGratuitesAujourdhui = () => (premierJour() === today() ? VIDEOS_GRATUITES.premierJour : VIDEOS_GRATUITES.parJour)

function vuesDuJour() {
  const v = read("freeViews", null)
  return v && v.day === today() ? v : { day: today(), ids: [] }
}

// ---------- Leçon du jour (gratuit) : la même pour tout le monde, change chaque jour ----------
export function leconDuJour(lessons) {
  const d = new Date(`${today()}T12:00:00`)
  const n = Math.floor(d.getTime() / 86400000)
  return lessons[n % lessons.length]
}

// ---------- LA fonction centrale ----------
// limite(fonctionnalite) : la valeur du tableau pour l'offre actuelle.
export function limite(fonctionnalite, offre = offreActuelle()) {
  const v = DROITS[fonctionnalite]?.[offre]
  if (v === "freePerDay") return videosGratuitesAujourdhui()
  return v
}

// peutAcceder(fonctionnalite, contexte) → true / false.
// contexte : { id } pour une vidéo ou une leçon, { niveau } pour le Fou ou une ceinture,
// { nombre } pour un compteur (cartes du carnet…), { lessons } pour la leçon du jour.
export function peutAcceder(fonctionnalite, contexte = {}, offre = offreActuelle()) {
  const v = limite(fonctionnalite, offre)
  switch (fonctionnalite) {
    case "videosParJour": {
      if (v === Infinity) return true
      const vues = vuesDuJour()
      return (contexte.id && vues.ids.includes(contexte.id)) || vues.ids.length < v
    }
    case "toutesLesLecons": {
      if (v) return true
      // Gratuit : la leçon du jour, plus les vidéos déjà regardées aujourd'hui dans le fil
      if (contexte.lessons && leconDuJour(contexte.lessons)?.id === contexte.id) return true
      return !!contexte.id && vuesDuJour().ids.includes(contexte.id)
    }
    case "niveauFouMax":
    case "ceinturesMax":
      return (contexte.niveau ?? 1) <= v
    case "cartesCarnet": {
      if (v === Infinity) return true
      // { id, ids } : les cartes gardent leur ordre d'arrivée ; seules les v premières restent ouvertes
      // (les autres, gagnées pendant un abonnement, restent visibles mais verrouillées)
      if (contexte.id && contexte.ids) {
        const i = contexte.ids.indexOf(contexte.id)
        return i >= 0 ? i < v : contexte.ids.length < v
      }
      return (contexte.nombre ?? 0) < v
    }
    default:
      if (typeof v === "number") return (contexte.nombre ?? 0) < v
      return !!v
  }
}

// L'offre la moins chère qui débloque (pour les murs payants).
export function offreQuiDebloque(fonctionnalite, contexte = {}) {
  return ORDRE.find((o) => o !== "gratuit" && peutAcceder(fonctionnalite, contexte, o)) ?? "club"
}

// ---------- Compteurs ----------
export function compterVue(id) {
  if (limite("videosParJour") === Infinity) return
  const v = vuesDuJour()
  if (!v.ids.includes(id)) { v.ids.push(id); write("freeViews", v) }
}
export const videosRestantes = () => {
  const l = limite("videosParJour")
  return l === Infinity ? Infinity : Math.max(0, l - vuesDuJour().ids.length)
}

// Explications IA (Maître) : 30 par jour, remis à zéro à minuit, heure de Paris.
const jourParis = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" })
export function explicationsRestantes() {
  const max = limite("explicationsIAParJour") ?? 0
  const c = read("iaCount", null)
  const used = c && c.day === jourParis() ? c.n : 0
  return Math.max(0, max - used)
}
export function compterExplication() {
  const c = read("iaCount", null)
  const n = c && c.day === jourParis() ? c.n : 0
  write("iaCount", { day: jourParis(), n: n + 1 })
}

// Prix affichés : « 3,99 € », « 39 € »
export const prix = (n) => `${Number.isInteger(n) ? n : n.toFixed(2).replace(".", ",")} €`
export const parMoisSurAn = (offre) => prix(Math.round((OFFRES[offre].an / 12) * 100) / 100)
