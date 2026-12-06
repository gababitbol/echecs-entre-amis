import { useState } from "react"
import { Link, navigate } from "../router.jsx"
import { PRICES, TRIAL_DAYS, getClub, joinClubTest, leaveClub, niceDay } from "../club.js"

// Page Club : ce que ça débloque, les deux formules, puis le paiement.
export function ClubPage() {
  const club = getClub()
  const [plan, setPlan] = useState("an")
  if (club) return <ClubMember club={club} />
  return (
    <main className="page tab-page club-page">
      <button className="back-btn" onClick={() => history.length > 1 ? history.back() : navigate("/")}>← Retour</button>
      <h1 className="page-title">Le Club Fou du Roi</h1>
      <p className="page-sub">Deviens imbattable sur les pièges, 1 minute par jour.</p>
      <ul className="perks">
        <li><b>∞</b><span><strong>Toutes les vidéos, sans limite</strong><br /><small>Plus de « 2 vidéos par jour ». Swipe autant que tu veux.</small></span></li>
        <li><b>♟</b><span><strong>Toutes les leçons à rejouer</strong><br /><small>Pièges, mats rapides, parties de légende.</small></span></li>
        <li><b>★</b><span><strong>Les nouvelles leçons en avant-première</strong><br /><small>De nouvelles vidéos chaque semaine.</small></span></li>
        <li><b>✓</b><span><strong>Sans pub, jamais</strong><br /><small>Et tu peux arrêter quand tu veux.</small></span></li>
      </ul>
      <div className="plans" role="radiogroup" aria-label="Formule">
        {Object.entries(PRICES).map(([id, p]) => (
          <button key={id} role="radio" aria-checked={plan === id} className={`plan ${plan === id ? "on" : ""}`} onClick={() => setPlan(id)}>
            {id === "an" && <span className="badge-best">−35 %</span>}
            <small>{p.label}</small>
            <strong>{p.price}</strong>
            <small>{p.note ?? p.per}</small>
          </button>
        ))}
      </div>
      <button className="cta-friend robot-go" onClick={() => navigate(`/club/paiement?plan=${plan}`)}>
        Essayer {TRIAL_DAYS} jours gratuits
      </button>
      <p className="game-hint center" style={{ marginTop: "var(--space-3)" }}>Puis {PRICES[plan].price} {PRICES[plan].per}. Annulable à tout moment.</p>
    </main>
  )
}

// Paiement : en « mode test » tant que le vrai paiement n'est pas branché.
// Aucune carte demandée, aucun argent prélevé : le bouton active simplement le Club.
export function CheckoutPage() {
  const plan = new URLSearchParams(location.search).get("plan") === "mois" ? "mois" : "an"
  const p = PRICES[plan]
  const [done, setDone] = useState(false)
  if (done) {
    return (
      <main className="page tab-page">
        <div className="club-on">
          <span className="big-check" aria-hidden="true">✓</span>
          <h1 className="page-title">Bienvenue dans le Club !</h1>
          <p className="page-sub">Toutes les vidéos sont débloquées. Bon swipe.</p>
          <button className="cta-friend robot-go" onClick={() => navigate("/")}>Regarder les vidéos</button>
        </div>
      </main>
    )
  }
  return (
    <main className="page tab-page club-page">
      <button className="back-btn" onClick={() => navigate("/club")}>← Le Club</button>
      <h1 className="page-title">Ton abonnement</h1>
      <div className="test-banner">
        <strong>Mode test.</strong> Le vrai paiement n'est pas encore branché : aucune carte n'est demandée et aucun argent n'est prélevé.
      </div>
      <div className="checkout-box">
        <div className="checkout-line"><span>Club Fou du Roi · {p.label}</span><span>{p.price}</span></div>
        <div className="checkout-line"><span>{TRIAL_DAYS} jours d'essai</span><span>0 €</span></div>
        <div className="checkout-line total"><span>À payer aujourd'hui</span><span>0 €</span></div>
      </div>
      <button className="cta-friend robot-go" onClick={() => { joinClubTest(plan); setDone(true) }}>
        Activer le Club (test)
      </button>
      <p className="game-hint center" style={{ marginTop: "var(--space-3)" }}>Ensuite {p.price} {p.per}, sauf si tu arrêtes avant.</p>
    </main>
  )
}

function ClubMember({ club }) {
  const [confirm, setConfirm] = useState(false)
  return (
    <main className="page tab-page club-page">
      <button className="back-btn" onClick={() => navigate("/moi")}>← Moi</button>
      <h1 className="page-title">Ton Club</h1>
      <div className="checkout-box">
        <div className="checkout-line"><span>Formule</span><span>{PRICES[club.plan]?.label} · {PRICES[club.plan]?.price}</span></div>
        <div className="checkout-line"><span>Membre depuis</span><span>{niceDay(club.since)}</span></div>
        <div className="checkout-line"><span>Essai gratuit jusqu'au</span><span>{niceDay(club.trialEnds)}</span></div>
        {club.test && <div className="checkout-line"><span>Mode</span><span>test (sans paiement)</span></div>}
      </div>
      <Link to="/" className="cta-friend">Regarder les vidéos</Link>
      {!confirm ? (
        <button className="btn ghost wide" onClick={() => setConfirm(true)}>Arrêter mon abonnement</button>
      ) : (
        <div className="game-banner">
          <span>Arrêter le Club ? Tu reviens à 2 vidéos par jour.</span>
          <button className="btn small" onClick={() => { leaveClub(); navigate("/moi") }}>Oui, arrêter</button>
          <button className="btn primary small" onClick={() => setConfirm(false)}>Non</button>
        </div>
      )}
    </main>
  )
}
