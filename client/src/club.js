// Ancienne interface « Club », gardée pour les écrans existants.
// Tout passe désormais par abonnement.js (peutAcceder) et abonnements.config.js.
import { OFFRES, ESSAI_JOURS, VIDEOS_GRATUITES } from "./abonnements.config.js"
import {
  getAbonnement, choisirOffreTest, arreterAbonnement, peutAcceder, compterVue,
  videosRestantes, videosGratuitesAujourdhui, prix, parMoisSurAn,
} from "./abonnement.js"

export const FREE_PER_DAY = VIDEOS_GRATUITES.parJour
export const FREE_FIRST_DAY = VIDEOS_GRATUITES.premierJour
export const freePerDay = videosGratuitesAujourdhui
export const TRIAL_DAYS = ESSAI_JOURS
// Prix du Club (offre mise en avant)
export const PRICES = {
  mois: { label: "Mensuel", price: prix(OFFRES.club.mois), per: "par mois" },
  an: { label: "Annuel", price: prix(OFFRES.club.an), per: "par an", note: `soit ${parMoisSurAn("club")} par mois` },
}

// { id, plan: "mois" | "an", since, trialEnds, test } ou null en gratuit
export function getClub() {
  const a = getAbonnement()
  return a ? { ...a, plan: a.cycle, nom: OFFRES[a.id]?.nom ?? "Club" } : null
}
export const isClub = () => !!getAbonnement()
export const joinClubTest = (plan) => choisirOffreTest("club", plan)
export const leaveClub = arreterAbonnement

export const canWatch = (id) => peutAcceder("videosParJour", { id })
export const countView = compterVue
export const freeLeft = () => videosRestantes()

export function niceDay(day) {
  return day ? new Date(`${day}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "—"
}
