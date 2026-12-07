// Le Fou (nom de code Pico, voir MARQUE.md) dans une de ses 8 expressions.
// Dessins générés par marque/lutins/gen.mjs → public/brand/fou/. En petit (≤ 56 px), on ne montre que la tête.
export const HUMEURS = ["moqueur", "choque", "mdr", "fier", "decu", "concentre", "encourageant", "endormi"]

// Situation d'une réplique (fou/repliques.js) → expression
const PAR_SITUATION = {
  gaffe: "moqueur", beauCoup: "choque", matRate: "moqueur", mat: "mdr", enPrise: "moqueur", roque: "moqueur",
  dameTot: "moqueur", temps: "concentre", victoire: "fier", defaite: "moqueur", serie: "encourageant",
  examen: "concentre", retour: "encourageant", matin: "encourageant", jokers: "decu", rate: "moqueur",
  mur: "encourageant", vide: "endormi", erreur: "decu", fil: "moqueur", analyse: "concentre", joker: "fier",
}
export function humeurDe(situation = "") {
  const s = situation.startsWith("match") ? situation[5].toLowerCase() + situation.slice(6) : situation
  return PAR_SITUATION[s] ?? (s === "beau" ? "choque" : "moqueur")
}

export default function FouImg({ humeur = "moqueur", size = 48, className }) {
  const h = HUMEURS.includes(humeur) ? humeur : "moqueur"
  const tete = size <= 56
  return <img src={`/brand/fou/${tete ? "tete-" : ""}${h}.svg`} alt="" width={size} height={size} className={className} style={{ objectFit: "contain" }} />
}
