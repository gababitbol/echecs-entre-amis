import { useEffect, useRef, useState } from "react"
import { Link, navigate } from "../router.jsx"
import { createRoom, findRoom, wakeServer } from "../net.js"
import CodeBoxes from "./CodeBoxes.jsx"
import { lessons } from "../lessons/index.js"
import { getProgress } from "../progress.js"
import { getBook, cardState, dueIds } from "../trapbook.js"
import LessonTile from "./LessonTile.jsx"
import Icon from "./Icons.jsx"
import { useUser, AccountCard } from "./Account.jsx"
import { accountsReady } from "../account.js"
import { getClub, freeLeft, FREE_PER_DAY } from "../club.js"

// Les 5 onglets du site (barre en bas sur téléphone, à gauche sur ordinateur).
export const TABS = [
  { id: "videos", to: "/", label: "Vidéos" },
  { id: "jouer", to: "/jouer", label: "Jouer" },
  { id: "ceintures", to: "/ceintures", label: "Ceintures" },
  { id: "analyse", to: "/analyse", label: "Analyse" },
  { id: "moi", to: "/moi", label: "Moi" },
]

export function tabOf(path) {
  if (/^\/(jouer|creer|rejoindre|partie|salle|local|robot)/.test(path)) return "jouer"
  if (path.startsWith("/ceintures")) return "ceintures"
  if (path.startsWith("/analyse")) return "analyse"
  if (/^\/(moi|carnet|club|compte)/.test(path)) return "moi"
  return "videos"
}

export function TabBar({ path }) {
  const active = tabOf(path)
  const due = dueIds().length
  return (
    <nav className="tabbar" aria-label="Navigation principale">
      <Link to="/" className="tabbar-brand">
        <img src="/brand/mark.svg" alt="" width="34" height="34" />
        <span>Fou du Roi</span>
      </Link>
      {TABS.map((tab) => (
        <Link key={tab.id} to={tab.to} className={`tab ${active === tab.id ? "active" : ""}`}>
          <span className="tab-icon" aria-hidden="true"><Icon name={tab.id} /></span>
          <span className="tab-label">{tab.label}</span>
          {tab.id === "moi" && due > 0 && <span className="tab-badge" aria-label={`${due} à réviser`}>{due}</span>}
        </Link>
      ))}
    </nav>
  )
}

// Le Fou explique quoi faire quand il n'y a rien à montrer (jamais de page vide).
export function FouEmpty({ title, text, action }) {
  return (
    <div className="fou-empty">
      <img src="/brand/mark.svg" alt="" width="88" height="88" />
      <strong>{title}</strong>
      <p>{text}</p>
      {action}
    </div>
  )
}

// Toutes les leçons en grille (depuis le fil : bouton « Toutes »)
export function VideosPage() {
  const progress = getProgress()
  const due = dueIds().length
  const book = getBook()
  const earned = lessons.filter((l) => cardState(book[l.id]).earned).length
  return (
    <main className="page tab-page wide">
      <Link to="/" className="back-btn">← Retour au fil</Link>
      <h1 className="page-title">Toutes les leçons</h1>
      <div className="home-stats">
        <Link to="/carnet"><strong>{due}</strong><small>{due > 1 ? "cartes à réviser" : "carte à réviser"}</small></Link>
        <Link to="/carnet"><strong>{earned}</strong><small>{earned > 1 ? "cartes gagnées" : "carte gagnée"}</small></Link>
      </div>
      <div className="tile-grid">
        {lessons.map((l) => <LessonTile key={l.id} lesson={l} state={progress[l.id]} />)}
      </div>
    </main>
  )
}

// ♟️ Jouer : de grosses cartes, une action chacune. « Créer une salle » crée la salle en un seul tap.
export function PlayPage() {
  const [busy, setBusy] = useState(false)
  const [slow, setSlow] = useState(false)
  const [error, setError] = useState(null)
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState(null)
  const [searching, setSearching] = useState(false)
  const [code, setCode] = useState("")
  const input = useRef(null)

  useEffect(() => { wakeServer() }, [])

  async function create() {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      const room = await createRoom({}, () => setSlow(true))
      navigate(`/partie/${room.key}`)
    } catch (e) {
      setError(e.message)
      setBusy(false)
      setSlow(false)
    }
  }

  async function join(c) {
    setSearching(true)
    setJoinError(null)
    try {
      const key = await findRoom(c)
      navigate(`/partie/${key}`)
    } catch (e) {
      setJoinError(e.message)
      setSearching(false)
      setCode("")
      input.current?.focus()
    }
  }

  function openJoin() {
    setJoining(true)
    input.current?.focus() // tout de suite, dans le tap : sinon l'iPhone n'ouvre pas le clavier
  }

  return (
    <main className="page tab-page">
      <h1 className="page-title">Jouer</h1>
      <div className="play-cards">
        <div className="create-row">
          <button className="play-card primary" onClick={create} disabled={busy}>
            <span className="play-icon" aria-hidden="true">{busy ? <span className="spinner" /> : <Icon name="plus" size={28} />}</span>
            <span>
              <strong>Créer une salle</strong>
              <small>{busy ? (slow ? "Le serveur se réveille, quelques secondes…" : "Création de la salle…") : "Joue avec un ami. Tu reçois un code à lui envoyer."}</small>
            </span>
          </button>
          <button className="settings-btn" onClick={() => navigate("/creer")} aria-label="Réglages de la partie (temps, couleur)">
            <Icon name="gear" /><small>Réglages</small>
          </button>
        </div>
        {error && <p className="error">{error}</p>}

        <div className={`play-card join ${joining ? "open" : ""}`} onClick={joining ? undefined : openJoin} role={joining ? undefined : "button"} tabIndex={joining ? undefined : 0}
          onKeyDown={(e) => { if (!joining && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openJoin() } }}>
          <span className="play-icon" aria-hidden="true">{searching ? <span className="spinner" /> : <Icon name="key" size={28} />}</span>
          <span className="join-body">
            <strong>Rejoindre une salle</strong>
            <small>{searching ? "Recherche de la salle…" : "Ton ami t'a donné un code ?"}</small>
            <span className="join-boxes">
              <CodeBoxes ref={input} value={code} onChange={(v) => { setCode(v); setJoinError(null) }} onComplete={join} />
              {joinError && <span className="error join-error">{joinError}</span>}
            </span>
          </span>
        </div>

        <button className="play-card" onClick={() => navigate("/local")}>
          <span className="play-icon" aria-hidden="true"><Icon name="phone" size={28} /></span>
          <span><strong>À deux sur ce téléphone</strong><small>Vous jouez chacun votre tour sur le même écran.</small></span>
        </button>

        <button className="play-card" onClick={() => navigate("/robot")}>
          <span className="play-icon" aria-hidden="true"><Icon name="robot" size={28} /></span>
          <span><strong>Jouer contre le Fou</strong><small>Entraîne-toi contre le robot, du Fou endormi au Fou diabolique.</small></span>
        </button>
      </div>
    </main>
  )
}

export function BeltsPage() {
  return (
    <main className="page tab-page">
      <h1 className="page-title">Ceintures</h1>
      <FouEmpty
        title="Ta première ceinture arrive bientôt"
        text="Comme au judo : blanche, jaune, orange… Chaque leçon réussie te rapproche de l'examen. En attendant, commence par une vidéo."
        action={<Link to="/" className="btn primary wide">Regarder une vidéo</Link>}
      />
    </main>
  )
}

export function AnalysisPage() {
  return (
    <main className="page tab-page">
      <h1 className="page-title">Analyse</h1>
      <FouEmpty
        title="Donne-moi ton pseudo, je te dis pourquoi tu perds."
        text="Bientôt, le Fou lira tes parties Lichess ou Chess.com et te montrera tes erreurs qui reviennent."
        action={<Link to="/" className="btn primary wide">En attendant, une vidéo</Link>}
      />
    </main>
  )
}

export function MePage() {
  const user = useUser()
  const [, setTick] = useState(0)
  useEffect(() => {
    const on = () => setTick((n) => n + 1)
    window.addEventListener("club:change", on)
    return () => window.removeEventListener("club:change", on)
  }, [])
  const book = getBook()
  const earned = lessons.filter((l) => cardState(book[l.id]).earned).length
  const due = dueIds().length
  const seen = Object.values(getProgress()).filter((p) => p.vu).length
  const club = getClub()
  return (
    <main className="page tab-page">
      <h1 className="page-title">Moi</h1>

      {user ? (
        <AccountCard user={user} onClick={() => navigate("/compte")} />
      ) : accountsReady ? (
        <div className="account-card">
          <span className="avatar-big" aria-hidden="true">?</span>
          <span><strong>Crée ton compte</strong><small>Pour garder tes cartes sur tous tes appareils.</small></span>
          <button className="btn primary small" onClick={() => navigate("/compte?mode=creer")}>Créer</button>
        </div>
      ) : null}
      {!user && accountsReady && <button className="link-btn" onClick={() => navigate("/compte")}>J'ai déjà un compte : me connecter</button>}

      <div className="me-stats">
        <div><strong>{seen}</strong><small>vidéos vues</small></div>
        <div><strong>{earned}</strong><small>cartes gagnées</small></div>
        <div><strong>{due}</strong><small>à réviser</small></div>
      </div>
      <Link to="/carnet" className="play-card primary">
        <span className="play-icon" aria-hidden="true"><Icon name="cards" size={28} /></span>
        <span><strong>Mon carnet de pièges</strong><small>{due ? `${due} carte${due > 1 ? "s" : ""} à réviser aujourd'hui.` : "Tes cartes à gagner et à réviser."}</small></span>
      </Link>
      <Link to="/club" className="play-card">
        <span className="play-icon" aria-hidden="true"><Icon name="star" size={28} /></span>
        <span>
          <strong>{club ? "Membre du Club ✓" : "Club Fou du Roi"}</strong>
          <small>{club ? `Toutes les vidéos sans limite${club.test ? " (mode test)" : ""}. Gérer mon abonnement.` : `${freeLeft()} vidéo${freeLeft() > 1 ? "s" : ""} gratuite${freeLeft() > 1 ? "s" : ""} sur ${FREE_PER_DAY} aujourd'hui. Le Club débloque tout.`}</small>
        </span>
      </Link>
    </main>
  )
}
