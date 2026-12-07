import { navigate } from "../router.jsx"
import { OFFRES, MURS, ESSAI_JOURS } from "../abonnements.config.js"
import { offreQuiDebloque, prix } from "../abonnement.js"
import { useState } from "react"
import { replique } from "../fou/fou.js"
import FouImg from "../fou/FouImg.jsx"

// Mur payant commun : ce qu'on rate + l'offre LA MOINS CHÈRE qui débloque + toujours un bouton pour fermer.
// fonctionnalite : une clé de DROITS (abonnements.config.js) ; contexte : comme pour peutAcceder().
export default function Paywall({ fonctionnalite = "videosParJour", contexte = {}, onLater, laterLabel, compact }) {
  const id = offreQuiDebloque(fonctionnalite, contexte)
  const o = OFFRES[id]
  const mur = MURS[fonctionnalite] ?? { titre: `Avec ${o.nom}`, texte: "" }
  const [fou] = useState(() => replique("mur"))
  const later = laterLabel ?? (fonctionnalite === "videosParJour" ? "Revenir demain gratuitement" : "Pas maintenant")
  return (
    <div className={`paywall ${compact ? "compact" : ""}`} role="dialog" aria-label={mur.titre}>
      <FouImg humeur="encourageant" size={64} />
      <strong>{mur.titre}</strong>
      <p>{mur.texte}</p>
      {fou && !compact && <p className="paywall-fou">« {fou} »</p>}
      <button className="cta-friend paywall-cta" onClick={() => navigate(`/club?offre=${id}&cycle=mois`)}>
        {o.essai ? `Essayer ${o.nom} · ${ESSAI_JOURS} jours gratuits` : `Passer à ${o.nom} · ${prix(o.mois)} par mois`}
      </button>
      <button className="btn ghost wide" onClick={onLater ?? (() => navigate("/jouer"))}>{later}</button>
    </div>
  )
}
