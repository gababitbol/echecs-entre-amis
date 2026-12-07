import { GoogleLogo } from "./Icons.jsx"
import { useEffect, useState } from "react"
import { navigate } from "../router.jsx"
import { lessons } from "../lessons/index.js"
import { getProgress, getStreak } from "../progress.js"
import { getBook, cardState, dueIds } from "../trapbook.js"
import { getClub, freeLeft, freePerDay, niceDay } from "../club.js"
import { OFFRES, COMPARAISON } from "../abonnements.config.js"
import { Case } from "./Club.jsx"
import { choisirOffreTest, offreActuelle, prix, modeTest } from "../abonnement.js"
import { accountsReady, signInWithGoogle, signOut } from "../account.js"
import { isMuted, setMuted } from "../sounds.js"
import { MODES, getFouMode, setFouMode } from "../fou/fou.js"
import Tabs from "../ui/Tabs.jsx"
import { getThemeChoice, setThemeChoice } from "../ui/theme.js"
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
  const [theme, setTheme] = useState(getThemeChoice)
  const [fouMode, setFouModeState] = useState(getFouMode)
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
          <span className={`plan-pill ${club ? "club" : ""}`}>{club ? club.nom : "Gratuit"}</span>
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

      <Group title="Mon abonnement" className="me-abo-group">
        <MonAbonnement club={club} />
        <TroisFormules club={club} />
        {club ? (
          <>
            {club.trialEnds && <Row icon="M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" label="Fin de l'essai" value={niceDay(club.trialEnds)} />}
            <Row icon="M4 6h16M4 12h16M4 18h10" label="Gérer mon abonnement" onClick={() => navigate("/club")} chevron />
          </>
        ) : (
          <Row icon="M8 5v14l11-7z" label="Vidéos gratuites aujourd'hui" value={`${freeLeft()} sur ${freePerDay()}`} />
        )}
      </Group>

      <Group title="Paiement">
        <Row icon="M3 6h18v12H3zM3 10h18" label="Moyen de paiement" value={club?.test ? "Mode test" : "Aucun"} />
        <Row icon="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" label="Historique et factures" onClick={() => navigate("/moi/paiements")} chevron />
      </Group>

      <Group title="Mon apprentissage">
        <Row icon="M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM8 4v16" label="Mes jokers" badge={due || null} value={due ? null : `${earned} gagnée${earned > 1 ? "s" : ""}`} onClick={() => navigate("/carnet")} chevron />
        <Row icon="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" label="Toutes les leçons" value={`${seen}/${lessons.length}`} onClick={() => navigate("/lecons")} chevron />
        <Row icon="M5 8h14v11H5zM12 4v4M9 13h.01M15 13h.01" label="Jouer contre le Fou" value={best ? `${best}/5 battus` : "à découvrir"} onClick={() => navigate("/robot")} chevron />
      </Group>

      <Group title="Réglages">
        <div className="me-theme">
          <span className="me-row-label">Apparence</span>
          <Tabs label="Apparence" value={theme} onChange={(t) => { setTheme(t); setThemeChoice(t) }}
            items={[{ id: "dark", label: "Sombre" }, { id: "light", label: "Clair" }, { id: "system", label: "Téléphone" }]} />
        </div>
        <div className="me-theme">
          <span className="me-row-label">Le Fou</span>
          <Tabs label="Le Fou commente tes parties" value={fouMode} onChange={(m) => { setFouModeState(m); setFouMode(m) }} items={MODES} />
        </div>
        <Row icon="M11 5 6 9H3v6h3l5 4zM16 9a4 4 0 0 1 0 6" label="Sons du jeu"
          toggle={!muted} onClick={() => { setMuted(!muted); setMutedState(!muted) }} />
        <Row icon="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01" label="Comment ça marche" onClick={() => navigate("/aide")} chevron />
        <Row icon="M4 4v6h6M20 20v-6h-6M5 14a7 7 0 0 0 12 3M19 10A7 7 0 0 0 7 7" label="Revoir la présentation"
          onClick={() => { try { sessionStorage.setItem("welcomeAgain", "1") } catch { /* rien */ } location.href = "/" }} chevron />
        {modeTest() && <details className="test-mode">
          <summary>Mode test des abonnements</summary>
          <div className="me-theme">
            <span className="me-row-label">Simuler une formule (aucun paiement)</span>
            <Tabs label="Formule simulée" value={offreActuelle()} onChange={(id) => { choisirOffreTest(id, club?.plan ?? "mois") }}
              items={["gratuit", "eleve", "club", "maitre"].map((id) => ({ id, label: OFFRES[id].nom }))} />
          </div>
        </details>}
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
          <Row icon="M6 3h12v18l-3-2-3 2-3-2-3 2z" label={`${club.trialEnds ? "Essai gratuit" : "Activation (test)"} · ${club.nom} ${club.plan === "an" ? "annuel" : "mensuel"}`} value={`${niceDay(club.since)} · 0 €`} />
        </Group>
      ) : (
        <p className="page-sub">Aucun paiement pour l'instant.</p>
      )}
      {club?.test && <p className="test-banner">Mode test : aucun paiement réel n'a eu lieu. Les vraies factures apparaîtront ici dès que le paiement sera branché.</p>}
    </main>
  )
}

// Ma formule actuelle, ce qu'elle contient (lu dans COMPARAISON), et « Comparer les formules ».
function MonAbonnement({ club }) {
  const id = offreActuelle()
  const o = OFFRES[id]
  const tarif = club ? `${prix(club.plan === "an" ? o.an : o.mois)} ${club.plan === "an" ? "par an" : "par mois"}` : "0 €"
  return (
    <div className="mon-abo">
      <div className="mon-abo-nom"><strong>{o.nom}</strong><small>{tarif}</small></div>
      <ul aria-label={`Ce que contient ${o.nom}`}>
        {COMPARAISON.map((r) => {
          const v = r.valeur(id)
          return <li key={r.id} className={v ? "" : "non"}><span>{r.label}</span><Case v={v} /></li>
        })}
      </ul>
      <button className={`btn wide ${club ? "" : "primary"}`} onClick={() => navigate(`/club?offre=${id === "gratuit" ? "club" : id}&comparer`)}>Comparer les formules</button>
    </div>
  )
}

// Sur ordinateur : les 3 formules côte à côte (comme la page Tarifs), la mienne mise en avant.
// Sur téléphone, cette grille est cachée : on garde la carte de ma formule (MonAbonnement).
const TROIS = ["eleve", "club", "maitre"]
function TroisFormules({ club }) {
  const mien = offreActuelle()
  return (
    <div className="abo-3">
      {mien === "gratuit" && <p className="abo-3-gratuit">Ta formule : <strong>Gratuit</strong>. Voici ce que chaque formule débloque.</p>}
      <div className="abo-3-grille">
        {TROIS.map((id) => {
          const o = OFFRES[id]
          const moi = id === mien
          return (
            <section key={id} className={`abo-3-carte ${moi ? "moi" : ""} ${o.vedette && !moi && mien === "gratuit" ? "star" : ""}`} aria-label={`Formule ${o.nom}${moi ? " (la tienne)" : ""}`}>
              {moi && <span className="abo-3-badge">Ta formule</span>}
              {!moi && o.vedette && mien === "gratuit" && <span className="abo-3-badge star">Le plus choisi</span>}
              <h3>{o.nom}</h3>
              <p className="abo-3-prix"><strong>{prix(moi && club?.plan === "an" ? o.an : o.mois)}</strong> {moi && club?.plan === "an" ? "par an" : "par mois"}</p>
              <ul>
                {COMPARAISON.map((r) => {
                  const v = r.valeur(id)
                  return <li key={r.id} className={v ? "" : "non"}><span>{r.label}</span><Case v={v} /></li>
                })}
              </ul>
              {moi
                ? <button className="btn wide" onClick={() => navigate("/club")}>Gérer mon abonnement</button>
                : <button className={`btn wide ${o.vedette ? "primary" : ""}`} onClick={() => navigate(`/club?offre=${id}`)}>Choisir {o.nom}</button>}
            </section>
          )
        })}
      </div>
    </div>
  )
}

function Stat({ n, label, small }) {
  return <div className="me-stat"><strong className={small ? "small" : ""}>{n}</strong><small>{label}</small></div>
}

function Group({ title, children, className = "" }) {
  return (
    <section className={`me-group ${className}`}>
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
