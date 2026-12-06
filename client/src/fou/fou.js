// Le Fou commentateur : choisit une réplique (au hasard, sans répétition) et la fait apparaître
// dans la bulle (FouBulle.jsx). Réglage dans Moi → Réglages « Le Fou ».
import { REPLIQUES, SITUATIONS } from "./repliques.js"

export const MODES = [
  { id: "bavard", label: "Bavard" },
  { id: "normal", label: "Normal" },
  { id: "discret", label: "Discret" },
  { id: "muet", label: "Muet" },
]
// En Discret, il ne parle que pour les grands moments.
const GRANDS = new Set(["mat", "matRate", "gaffe", "victoire", "defaite", "serie", "examen", "jokers", "matchGaffe", "matchMatRate", "matchMat"])
// Toujours dits, même si le Fou vient de parler (fin de partie, mat).
const PRIORITAIRES = new Set(["mat", "victoire", "defaite", "serie", "matRate", "jokers", "matchMat", "matchMatRate"])

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* plein */ } }

export const getFouMode = () => read("fouMode", "normal")
export function setFouMode(m) { write("fouMode", m); dispatchEvent(new Event("fou:mode")) }

// ---------- état d'une partie ----------
let partie = { dites: new Set(), dernierCoup: -99, ecart: 3, calme: false }
const recentes = [] // les 3 dernières répliques (pour espacer « Par mes grelots ! »)

// calme = examen de ceinture ou plusieurs défaites d'affilée : aucune moquerie, il encourage.
export function nouvellePartie({ calme = false } = {}) {
  partie = { dites: new Set(), dernierCoup: -99, ecart: 3, calme }
}
export const estCalme = () => partie.calme

// Au plus 1 intervention tous les 3-4 coups (Normal), 2 (Bavard), 5 (Discret).
function ecartPour(mode) {
  if (mode === "bavard") return 2
  if (mode === "discret") return 5
  return 3 + Math.round(Math.random())
}

const MOTS_PIECES = { n: "cavalier", b: "fou-là", r: "tour", q: "dame" }

// Tire une réplique : sac mélangé par situation (pas de répétition tant que le sac n'est pas vide),
// jamais deux fois la même dans une partie, et « Par mes grelots ! » au plus 1 fois sur 4.
export function replique(situation, { piece } = {}) {
  const toutes = REPLIQUES[situation] ?? []
  if (!toutes.length) return ""
  const sacs = read("fouSacs", {})
  let sac = (sacs[situation] ?? []).filter((i) => i < toutes.length)
  if (!sac.length) sac = toutes.map((_, i) => i).sort(() => Math.random() - 0.5)
  const grelotsRecents = recentes.some((t) => t.includes("grelots"))
  const ok = (i) => {
    const t = toutes[i]
    if (partie.dites.has(t)) return false
    if (grelotsRecents && t.includes("Par mes grelots")) return false
    if (situation === "enPrise") {
      for (const [p, mot] of Object.entries(MOTS_PIECES)) if (t.includes(mot) && p !== piece) return false
    }
    return true
  }
  let k = sac.findIndex(ok)
  if (k < 0) {
    // sac épuisé pour ce cas : on reprend dans toutes les répliques possibles
    const libre = toutes.map((_, i) => i).filter(ok)
    if (!libre.length) return ""
    sac = [libre[Math.floor(Math.random() * libre.length)], ...sac]
    k = 0
  }
  const [i] = sac.splice(k, 1)
  sacs[situation] = sac
  write("fouSacs", sacs)
  const texte = toutes[i]
  partie.dites.add(texte)
  recentes.push(texte)
  if (recentes.length > 3) recentes.shift()
  return texte
}

// Faire parler le Fou. coup = numéro du coup du joueur (pour l'espacement), optionnel.
// Renvoie true s'il a parlé.
export function dire(situation, { coup, piece, camp } = {}) {
  const mode = getFouMode()
  if (mode === "muet") return false
  if (mode === "discret" && !GRANDS.has(situation)) return false
  if (partie.calme && SITUATIONS[situation]?.moqueur) {
    if (situation !== "defaite") return false
    situation = "serie"
  }
  if (coup !== undefined && !PRIORITAIRES.has(situation) && coup - partie.dernierCoup < partie.ecart) return false
  let texte = replique(situation, { piece })
  if (!texte) return false
  if (camp) texte = texte.replaceAll("{camp}", camp)
  if (coup !== undefined) { partie.dernierCoup = coup; partie.ecart = ecartPour(mode) }
  dispatchEvent(new CustomEvent("fou:dire", { detail: { texte, situation } }))
  return true
}

// Série de défaites contre le Fou (pour passer en mode « encourage »).
export const defaitesDaffilee = () => read("fouDefaites", 0)
export function noterResultat(gagne) { write("fouDefaites", gagne ? 0 : defaitesDaffilee() + 1) }

// Salut à l'ouverture : « retour » après 3 jours d'absence, sinon « matin » à la 1re visite du jour avant midi.
export function saluer() {
  const today = new Date().toLocaleDateString("sv-SE")
  const last = read("fouVu", null)
  write("fouVu", today)
  if (!last || last === today) return
  const jours = (new Date(today) - new Date(last)) / 86400000
  if (jours >= 3) dire("retour")
  else if (new Date().getHours() < 12) dire("matin")
}

// Une phrase précise (jokers…) : toujours dite, même en Muet, car c'est le joueur qui l'a demandée.
export function direTexte(texte) {
  dispatchEvent(new CustomEvent("fou:dire", { detail: { texte, situation: "joker" } }))
}
