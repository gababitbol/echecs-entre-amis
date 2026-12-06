import { useEffect, useState } from "react"
import { navigate } from "../router.jsx"
import { lessons } from "../lessons/index.js"
import { getProgress, getStreak } from "../progress.js"
import { getBook, cardState, dueIds } from "../trapbook.js"
import { getClub, PRICES, freeLeft, freePerDay, FREE_PER_DAY, niceDay } from "../club.js"
import { accountsReady, signInWithGoogle, signOut } from "../account.js"
import { isMuted, setMuted } from "../sounds.js"
import { useUser } from "./Account.jsx"
import { LEVELS, bestBeaten } from "./RobotGame.jsx"

// Espace « Moi » : compte, abonnement, paiement, progression, réglages.
function useClub() {
  const [club, setClub] = useState(getClub)
  useEffect(() => {
    const on = () => setClub(getClub())
    window.addEventListener("club:change", on)
    return () => window.removeEventListener("club:change", on)
  }, [])
  return club
}

export default function MeSpace() {
  const user = useUser()
  const club = useClub()
  const [muted, setMutedState] = useState(isMuted)
  const [error, setError] = useState(null)

  const book = getBook()
  const earned = lessons.filter((l) => cardState(book[l.id]).earned).length
  const due = dueIds().length
  const seen = Object.values(getProgress()).filter((p) => p.vu).length
  const streak = getStreak()
  const best = bestBeaten()
  const name = user?.pseudo ?? "Invité"

  async function google() {
    setError(null)
    const r = await signInWithGoogle()
    if (r.error) setError(r.error)
  }

  return (
    <main className="page tab-page me-space">
      {/* En-tête du profil */}
      <section className="me-head">
        <span className={`me-avatar ${club ? "club" : ""}`} aria-hidden="true">{user ? name[0].toUpperCase() : <Svg d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6" />}</span>
        <div className="me-id">
          <h1>{name}</h1>
          <p>{user ? user.email : "Non connecté · ta progression est gardée sur cet appareil"}</p>
          <span className={`plan-pill ${club ? "club" : ""}`}>{club ? `Club ${PRICES[club.plan]?.label.toLowerCase()}` : "Gratuit"}</span>
        </div>
      </section>

      {!user && (
        <section className="me-auth">
          <button className="btn-google" onClick={google} disabled={!accountsReady}>
            <GoogleLogo /> Continuer avec Google
          </button>
          <button className="btn-email" onClick={() => navigate("/compte")} disabled={!accountsReady}>
            <Svg d="M4 6h16v12H4zM4 7l8 6 8-6" /> Continuer avec un e-mail
          </button>
          {!accountsReady && <p className="me-note">La connexion arrive très bientôt. En attendant, tout est gardé sur ce téléphone.</p>}
          {error && <p className="error">{error}</p>}
        </section>
      )}

      {/* Progression */}
      <section className="me-stats4" aria-label="Ma progression">
        <Stat n={streak} label={streak > 1 ? "jours d'affilée" : "jour d'affilée"} />
        <Stat n={seen} label="vidéos vues" />
        <Stat n={earned} label={`cartes sur ${lessons.length}`} />
        <Stat n={best ? LEVELS[best - 1].name : "—"} label="Fou battu" small />
      </section>

      <Group title="Abonnement">
        <Row icon="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" label="Formule"
          value={club ? `Club ${PRICES[club.plan]?.label.toLowerCase()} · ${PRICES[club.plan]?.price}` : "Gratuite"} />
        {club ? (
          <Row icon="M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" label="Fin de l'essai" value={niceDay(club.trialEnds)} />
        ) : (
          <Row icon="M8 5v14l11-7z" label="Vidéos gratuites aujourd'hui" value={`${freeLeft()} sur ${freePerDay()}`} />
        )}
        {club ? (
          <Row icon="M4 6h16M4 12h16M4 18h10" label="Gérer mon abonnement" onClick={() => navigate("/club")} chevron />
        ) : (
          <div className="club-pitch">
            <strong className="club-pitch-title">Passe au Club</strong>
            <div className="club-compare">
              <div><small>GRATUIT</small><p>{FREE_PER_DAY} vidéos par jour</p></div>
              <div className="on"><small>CLUB</small><p>Vidéos illimitées + toutes les leçons</p></div>
            </div>
            <ol className="club-steps">
              <li>Tu choisis ta formule</li>
              <li>7 jours gratuits, rien à payer aujourd'hui</li>
              <li>Tu peux arrêter en 1 clic avant la fin</li>
            </ol>
            <button className="club-cta" onClick={() => navigate("/club")}>Essayer 7 jours gratuits</button>
            <small className="club-fine">Ensuite 3,25 € par mois avec l'année ({PRICES.an.price}), ou {PRICES.mois.price} au mois.</small>
          </div>
        )}
      </Group>

      <Group title="Paiement">
        <Row icon="M3 6h18v12H3zM3 10h18" label="Moyen de paiement" value={club?.test ? "Mode test" : "Aucun"} />
        <Row icon="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" label="Historique et factures" onClick={() => navigate("/moi/paiements")} chevron />
      </Group>

      <Group title="Mon apprentissage">
        <Row icon="M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM8 4v16" label="Carnet de pièges" badge={due || null} value={due ? null : `${earned} gagnée${earned > 1 ? "s" : ""}`} onClick={() => navigate("/carnet")} chevron />
        <Row icon="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" label="Toutes les leçons" value={`${seen}/${lessons.length}`} onClick={() => navigate("/lecons")} chevron />
        <Row icon="M5 8h14v11H5zM12 4v4M9 13h.01M15 13h.01" label="Jouer contre le Fou" value={best ? `${best}/5 battus` : "à découvrir"} onClick={() => navigate("/robot")} chevron />
      </Group>

      <Group title="Réglages">
        <Row icon="M11 5 6 9H3v6h3l5 4zM16 9a4 4 0 0 1 0 6" label="Sons du jeu"
          toggle={!muted} onClick={() => { setMuted(!muted); setMutedState(!muted) }} />
        <Row icon="M4 4v6h6M20 20v-6h-6M5 14a7 7 0 0 0 12 3M19 10A7 7 0 0 0 7 7" label="Revoir la présentation"
          onClick={() => { try { localStorage.removeItem("welcomed"); sessionStorage.removeItem("introSeen") } catch { /* rien */ } location.href = "/" }} chevron />
      </Group>

      {user && (
        <Group title="Compte">
          <Row icon="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6" label="Mes informations" onClick={() => navigate("/compte")} chevron />
          <Row icon="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3" label="Se déconnecter" danger onClick={() => signOut()} />
        </Group>
      )}

      <p className="me-foot">Fou du Roi · L'école d'échecs en 1 minute</p>
    </main>
  )
}

export function PaymentsPage() {
  const club = getClub()
  return (
    <main className="page tab-page me-space">
      <button className="back-btn" onClick={() => navigate("/moi")}>← Moi</button>
      <h1 className="page-title">Historique et factures</h1>
      {club ? (
        <Group title="Paiements">
          <Row icon="M6 3h12v18l-3-2-3 2-3-2-3 2z" label={`Essai gratuit · Club ${PRICES[club.plan]?.label.toLowerCase()}`} value={`${niceDay(club.since)} · 0 €`} />
        </Group>
      ) : (
        <p className="page-sub">Aucun paiement pour l'instant.</p>
      )}
      {club?.test && <p className="test-banner">Mode test : aucun paiement réel n'a eu lieu. Les vraies factures apparaîtront ici dès que le paiement sera branché.</p>}
    </main>
  )
}

function Stat({ n, label, small }) {
  return <div className="me-stat"><strong className={small ? "small" : ""}>{n}</strong><small>{label}</small></div>
}

function Group({ title, children }) {
  return (
    <section className="me-group">
      <h2>{title}</h2>
      <div className="me-rows">{children}</div>
    </section>
  )
}

function Row({ icon, label, value, onClick, chevron, toggle, badge, danger }) {
  const Tag = onClick ? "button" : "div"
  return (
    <Tag className={`me-row ${danger ? "danger" : ""}`} onClick={onClick} {...(toggle !== undefined ? { role: "switch", "aria-checked": toggle } : {})}>
      <span className="me-row-icon"><Svg d={icon} /></span>
      <span className="me-row-label">{label}</span>
      {badge && <span className="me-badge">{badge}</span>}
      {value && <span className="me-row-value">{value}</span>}
      {toggle !== undefined && <span className={`me-toggle ${toggle ? "on" : ""}`} aria-hidden="true"><i /></span>}
      {chevron && <Svg d="M9 5l7 7-7 7" className="me-chev" />}
    </Tag>
  )
}

function Svg({ d, className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
  )
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}
