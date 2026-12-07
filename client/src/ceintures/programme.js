// Les 7 ceintures (PLAN-ceintures.md), comme au judo : un programme de 4 modules (= 4 barrettes) + un examen.
// Une barrette = toutes les leçons du module regardées ET réussies une fois en pratique (carte gagnée).
// On démarre sans ceinture ; l'examen réussi donne la ceinture et un diplôme.
import { getProgress } from "../progress.js"
import { getBook, cardState } from "../trapbook.js"
import { peutAcceder } from "../abonnement.js"

export const CEINTURES = [
  { n: 1, nom: "Blanche", emoji: "⚪", elo: "débutant", themes: "Les mats les plus rapides, les premiers pièges, ne pas tomber dedans.",
    modules: [
      { nom: "Le mat en 2 coups", lecons: ["mat-de-l-idiot"] },
      { nom: "Le coup du berger", lecons: ["mat-du-berger"] },
      { nom: "Les mats éclair", lecons: ["caro-kann-etouffe", "mat-hollandais"] },
      { nom: "Premiers pièges", lecons: ["piege-viennoise", "gambit-du-roi-refuse"] },
    ] },
  { n: 2, nom: "Jaune", emoji: "🟡", elo: "600-900", themes: "Valeur des pièces, ne rien laisser en prise, ne pas sortir la dame trop tôt.",
    modules: [
      { nom: "Ne laisse rien en prise", lecons: ["defense-damiano", "gambit-dame-tour"] },
      { nom: "La dame en danger", lecons: ["petrov-decouverte"] },
      { nom: "Le roi trop exposé", lecons: ["piege-owen", "gambit-from"] },
      { nom: "Le gambit piégé", lecons: ["piege-englund"] },
    ] },
  { n: 3, nom: "Orange", emoji: "🟠", elo: "900-1200", themes: "Fourchette, clouage, attaque double, gagner du matériel.",
    modules: [
      { nom: "La fourchette", lecons: ["fried-liver", "piege-de-lasker"] },
      { nom: "Le clouage", lecons: ["piege-de-mortimer", "piege-cambridge-springs"] },
      { nom: "L'attaque double", lecons: ["piege-fajarowicz", "piege-magnus-smith"] },
      { nom: "Gagner du matériel", lecons: ["arche-de-noe", "piege-de-l-elephant"] },
    ] },
  { n: 4, nom: "Verte", emoji: "🟢", elo: "1200-1500", themes: "Attaque à la découverte, sacrifices qui paient. Pièges : Légal, Blackburne.",
    modules: [
      { nom: "Le mat de Légal", lecons: ["mat-de-legal"] },
      { nom: "Le piège de Blackburne", lecons: ["piege-de-blackburne"] },
      { nom: "L'attaque à la découverte", lecons: ["piege-philidor", "piege-monticelli"] },
      { nom: "Pièges d'ouverture", lecons: ["canne-a-peche", "piege-halosar"] },
    ] },
  { n: 5, nom: "Bleue", emoji: "🔵", elo: "1500-1800", themes: "Caro-Kann, mats en quelques coups, pièges de gambit.",
    modules: [
      { nom: "Le piège de la Caro-Kann", lecons: ["reti-tartakower"] },
      { nom: "Mats en quelques coups", lecons: ["gambit-stafford", "piege-kieninger"] },
      { nom: "Pièges de gambit", lecons: ["piege-siberien", "scandinave-ba6"] },
      { nom: "Gagner la dame", lecons: ["piege-de-tarrasch", "piege-de-marshall"] },
    ] },
  { n: 6, nom: "Marron", emoji: "🟤", elo: "1800-2100", themes: "Combinaisons de 3-4 coups, sacrifice sur le roque.",
    modules: [
      { nom: "Le sacrifice grec", lecons: ["sacrifice-grec"] },
      { nom: "Le mat de Boden", lecons: ["mat-de-boden"] },
      { nom: "La partie de l'Opéra", lecons: ["partie-de-l-opera"] },
      { nom: "Le piège de Greco", lecons: ["piege-de-greco"] },
    ] },
  { n: 7, nom: "Noire", emoji: "⚫", elo: "2100+", themes: "Calcul profond, parties de légende commentées.",
    modules: [
      { nom: "L'Immortelle", lecons: ["partie-immortelle"] },
      { nom: "L'Éternelle", lecons: ["partie-eternelle"] },
      { nom: "La chasse au roi", lecons: ["chasse-au-roi"] },
      { nom: "Parties de légende", lecons: ["lasker-bauer", "fischer-fine"] },
    ] },
]

// ---------- ce qui est gardé dans le navigateur (en attendant les comptes) ----------
const CLE = "ceintures"
const read = () => { try { return JSON.parse(localStorage.getItem(CLE)) ?? {} } catch { return {} } }
const write = (v) => { try { localStorage.setItem(CLE, JSON.stringify(v)); dispatchEvent(new Event("ceintures:change")) } catch { /* plein */ } }
export const etatCeintures = () => ({ obtenues: {}, tentatives: [], ...read() })

// Une leçon est « terminée » quand elle est regardée et réussie une fois. La réussite est notée par la
// leçon elle-même (reussi) : en Gratuit le carnet s'arrête à 3 cartes, mais la ceinture blanche en demande 6.
export function leconTerminee(id, progress = getProgress(), book = getBook()) {
  return !!progress[id]?.vu && (!!progress[id]?.reussi || cardState(book[id]).earned)
}
export function barrettes(c, progress = getProgress(), book = getBook()) {
  return c.modules.map((m) => ({ ...m, faites: m.lecons.filter((id) => leconTerminee(id, progress, book)).length, ok: m.lecons.every((id) => leconTerminee(id, progress, book)) }))
}

// Ceinture actuelle = la plus haute obtenue à l'examen (0 = pas encore de ceinture)
export function ceintureActuelle(etat = etatCeintures()) {
  return Math.max(0, ...Object.keys(etat.obtenues).map(Number))
}

const JOUR = 24 * 3600 * 1000
// L'examen d'une ceinture : ouvert si l'offre la couvre, si les 4 barrettes sont là (ou si l'analyse
// de parties l'a conseillée : un joueur déjà fort passe les examens à la suite), et 24 h après un échec.
export function examen(c, etat = etatCeintures()) {
  const offre = peutAcceder("ceinturesMax", { niveau: c.n })
  const toutes = barrettes(c).every((b) => b.ok)
  const conseillee = (etat.conseillee ?? 0) >= c.n
  // les examens se passent dans l'ordre (un joueur conseillé les enchaîne, sans les leçons)
  const precedente = c.n === 1 || !!etat.obtenues[c.n - 1]
  const dernier = etat.tentatives.filter((t) => t.n === c.n).at(-1)
  const attente = dernier && !dernier.ok ? Math.max(0, dernier.t + JOUR - Date.now()) : 0
  return { offre, toutes, conseillee, precedente, attente, obtenue: !!etat.obtenues[c.n], ouvert: offre && (toutes || conseillee) && precedente && attente === 0 }
}

export function noterTentative(n, epreuves, ok) {
  const e = etatCeintures()
  e.tentatives = [...e.tentatives, { n, t: Date.now(), epreuves, ok }].slice(-50)
  let diplome = null
  if (ok && !e.obtenues[n]) {
    diplome = { n, date: new Date().toLocaleDateString("sv-SE"), numero: numeroDiplome(n) }
    e.obtenues = { ...e.obtenues, [n]: diplome }
  }
  write(e)
  return diplome ?? e.obtenues[n] ?? null
}
export function conseillerCeinture(n) { const e = etatCeintures(); write({ ...e, conseillee: Math.max(e.conseillee ?? 0, n) }) }
export function nomDuJoueur() { return etatCeintures().nom ?? "" }
export function changerNom(nom) { write({ ...etatCeintures(), nom: nom.slice(0, 24) }) }

// Numéro unique du diplôme : ceinture + date + 4 caractères au hasard (ex. FDR-3-261206-K7QX)
function numeroDiplome(n) {
  const d = new Date().toLocaleDateString("sv-SE").slice(2).replace(/-/g, "")
  const r = Array.from({ length: 4 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("")
  return `FDR-${n}-${d}-${r}`
}

// Ceinture de départ conseillée d'après l'analyse des parties (classement du site + précision)
export function ceintureConseillee(elo, precision = 0) {
  const e = (elo ?? 0) + (precision >= 90 ? 100 : precision < 70 ? -100 : 0)
  if (e >= 2100) return 7
  if (e >= 1800) return 6
  if (e >= 1500) return 5
  if (e >= 1200) return 4
  if (e >= 900) return 3
  if (e >= 600) return 2
  return 1
}
