import { useState } from "react"
import { Link, navigate } from "../router.jsx"
import { OFFRES, FAMILLE, ESSAI_JOURS } from "../abonnements.config.js"
import { getAbonnement, choisirOffreTest, arreterAbonnement, prix, parMoisSurAn } from "../abonnement.js"
import { niceDay } from "../club.js"
import Icon from "./Icons.jsx"

const CARTES = ["eleve", "club", "maitre"]
const economie = (o) => Math.round((1 - OFFRES[o].an / (OFFRES[o].mois * 12)) * 100)

// Page Tarifs : interrupteur Mensuel / Annuel, 3 offres (Club au centre), bande Famille,
// « Annulable en 1 clic », 3 questions fréquentes. (PLAN-abonnements.md §3)
export function ClubPage() {
  const params = new URLSearchParams(location.search)
  const [cycle, setCycle] = useState(params.get("cycle") === "mois" ? "mois" : "an")
  const voulue = params.get("offre")
  const abo = getAbonnement()
  if (abo && !voulue) return <ClubMember abo={abo} />
  return (
    <main className="page tab-page pricing">
      <button className="back-btn" onClick={() => (history.length > 1 ? history.back() : navigate("/"))}>← Retour</button>
      <h1 className="page-title">Choisis ta formule</h1>
      <p className="page-sub">Sans pub, jamais. Tu peux arrêter en 1 clic.</p>

      <div className="cycle-switch" role="radiogroup" aria-label="Paiement">
        <button role="radio" aria-checked={cycle === "mois"} className={cycle === "mois" ? "on" : ""} onClick={() => setCycle("mois")}>Mensuel</button>
        <button role="radio" aria-checked={cycle === "an"} className={cycle === "an" ? "on" : ""} onClick={() => setCycle("an")}>
          Annuel <span className="cycle-save">2 mois offerts</span>
        </button>
      </div>

      <div className="offers">
        {CARTES.map((id) => {
          const o = OFFRES[id]
          const montant = cycle === "an" ? o.an : o.mois
          return (
            <section key={id} className={`offer ${o.vedette ? "star" : ""} ${voulue === id ? "wanted" : ""}`} aria-label={`Offre ${o.nom}`}>
              {o.vedette && <span className="offer-badge"><Icon name="star" size={14} /> Le plus choisi</span>}
              <h2>{o.nom}</h2>
              <p className="offer-price"><strong>{prix(montant)}</strong> <small>{cycle === "an" ? "par an" : "par mois"}</small></p>
              <p className="offer-sub">
                {cycle === "an" ? `soit ${parMoisSurAn(id)} par mois · −${economie(id)} %` : `ou ${prix(o.an)} par an`}
              </p>
              <ul>
                {o.avantages.map((a) => <li key={a}>{a}</li>)}
              </ul>
              <button className={`btn wide ${o.vedette ? "primary" : ""}`} onClick={() => navigate(`/club/paiement?offre=${id}&cycle=${cycle}`)}>
                {o.essai ? `Essayer ${ESSAI_JOURS} jours gratuits` : `Choisir ${o.nom}`}
              </button>
            </section>
          )
        })}
      </div>

      <section className="family-band">
        <div>
          <strong>Pour toute la famille</strong>
          <small>{prix(FAMILLE.an)} par an pour {FAMILLE.enfants} enfants, avec tout le Club et un tableau de bord parent.</small>
        </div>
        <button className="btn" disabled title="Bientôt">Bientôt</button>
      </section>

      <p className="pricing-fine">Annulable en 1 clic, à tout moment.</p>

      <section className="faq" aria-label="Questions fréquentes">
        <details>
          <summary>Comment annuler ?</summary>
          <p>Dans Moi → Abonnement → Gérer mon abonnement, un seul bouton. Tu gardes l'accès jusqu'à la fin de la période payée, et ta progression reste à toi.</p>
        </details>
        <details>
          <summary>Ça marche sur téléphone ?</summary>
          <p>Oui, Fou du Roi est fait pour le téléphone. Tu peux même l'ajouter à ton écran d'accueil comme une appli.</p>
        </details>
        <details>
          <summary>C'est quoi une ceinture ?</summary>
          <p>Comme au judo : blanche, jaune, orange… jusqu'à la noire. Chaque leçon et chaque carte du carnet te rapproche de la suivante. Dans le Club, chaque ceinture se passe avec un examen et un diplôme.</p>
        </details>
      </section>

      <div className="pricing-fou">
        <img src="/brand/mark.svg" alt="" width="56" height="56" />
        <p>« Un Fou qui avance en diagonale ne recule jamais. Sauf pour annuler en 1 clic. »</p>
      </div>
    </main>
  )
}

// Paiement : en « mode test » tant que Stripe n'est pas branché.
// Aucune carte demandée, aucun argent prélevé : le bouton active simplement l'offre.
export function CheckoutPage() {
  const params = new URLSearchParams(location.search)
  const id = OFFRES[params.get("offre")] && params.get("offre") !== "gratuit" ? params.get("offre") : "club"
  const cycle = params.get("cycle") === "mois" || params.get("plan") === "mois" ? "mois" : "an"
  const o = OFFRES[id]
  const montant = cycle === "an" ? o.an : o.mois
  const [done, setDone] = useState(false)
  if (done) {
    return (
      <main className="page tab-page">
        <div className="club-on">
          <span className="big-check" aria-hidden="true">✓</span>
          <h1 className="page-title">Bienvenue, {o.nom} !</h1>
          <p className="page-sub">Tout ce qui va avec ta formule est débloqué. Bon swipe.</p>
          <button className="cta-friend robot-go" onClick={() => navigate("/")}>Regarder les vidéos</button>
        </div>
      </main>
    )
  }
  return (
    <main className="page tab-page club-page">
      <button className="back-btn" onClick={() => navigate(`/club?offre=${id}&cycle=${cycle}`)}>← Les formules</button>
      <h1 className="page-title">Ton abonnement</h1>
      <div className="test-banner">
        <strong>Mode test.</strong> Le vrai paiement n'est pas encore branché : aucune carte n'est demandée et aucun argent n'est prélevé.
      </div>
      <div className="checkout-box">
        <div className="checkout-line"><span>{o.nom} · {cycle === "an" ? "Annuel" : "Mensuel"}</span><span>{prix(montant)}</span></div>
        {o.essai && <div className="checkout-line"><span>{ESSAI_JOURS} jours d'essai</span><span>0 €</span></div>}
        <div className="checkout-line total"><span>À payer aujourd'hui</span><span>{o.essai ? "0 €" : `${prix(montant)} (test : 0 €)`}</span></div>
      </div>
      <button className="cta-friend robot-go" onClick={() => { choisirOffreTest(id, cycle); setDone(true) }}>
        Activer {o.nom} (test)
      </button>
      <p className="game-hint center" style={{ marginTop: "var(--space-3)" }}>
        {o.essai ? `Ensuite ${prix(montant)} ${cycle === "an" ? "par an" : "par mois"}, sauf si tu arrêtes avant.` : "Annulable en 1 clic, à tout moment."}
      </p>
    </main>
  )
}

function ClubMember({ abo }) {
  const [confirm, setConfirm] = useState(false)
  const o = OFFRES[abo.id] ?? OFFRES.club
  const montant = abo.cycle === "an" ? o.an : o.mois
  return (
    <main className="page tab-page club-page">
      <button className="back-btn" onClick={() => navigate("/moi")}>← Moi</button>
      <h1 className="page-title">Ton abonnement</h1>
      <div className="checkout-box">
        <div className="checkout-line"><span>Formule</span><span>{o.nom} · {prix(montant)} {abo.cycle === "an" ? "par an" : "par mois"}</span></div>
        <div className="checkout-line"><span>Depuis le</span><span>{niceDay(abo.since)}</span></div>
        {abo.trialEnds && <div className="checkout-line"><span>Essai gratuit jusqu'au</span><span>{niceDay(abo.trialEnds)}</span></div>}
        {abo.test && <div className="checkout-line"><span>Mode</span><span>test (sans paiement)</span></div>}
      </div>
      <Link to="/club?offre=club" className="btn wide">Changer de formule</Link>
      <Link to="/" className="cta-friend">Regarder les vidéos</Link>
      {!confirm ? (
        <button className="btn ghost wide" onClick={() => setConfirm(true)}>Arrêter mon abonnement</button>
      ) : (
        <div className="game-banner">
          <span>Arrêter {o.nom} ? Ta progression est gardée ; tu reviens aux vidéos gratuites du jour.</span>
          <button className="btn small" onClick={() => { arreterAbonnement(); navigate("/moi") }}>Oui, arrêter</button>
          <button className="btn primary small" onClick={() => setConfirm(false)}>Non</button>
        </div>
      )}
    </main>
  )
}
