import { useEffect, useRef, useState } from "react"
import { Link, navigate } from "../router.jsx"
// Le module des salles (socket.io) est chargé seulement sur la page Jouer.
const net = () => import("../net.js")
import CodeBoxes from "../ui/CodeInput.jsx"
import { lessons } from "../lessons/index.js"
import { getProgress } from "../progress.js"
import { getBook, cardState, dueIds } from "../trapbook.js"
import LessonTile from "./LessonTile.jsx"
import Icon from "./Icons.jsx"
import { useUser, AccountCard } from "./Account.jsx"
import { accountsReady } from "../account.js"
import { getClub, freeLeft, freePerDay } from "../club.js"
import Paywall from "../ui/Paywall.jsx"

// Les 5 onglets du site (barre en bas sur téléphone, à gauche sur ordinateur).
export const TABS = [
  { id: "videos", to: "/", label: "Vidéos" },
  { id: "jouer", to: "/jouer", label: "Jouer" },
  { id: "ceintures", to: "/ceintures", label: "Ceintures" },
  { id: "carnet", to: "/carnet", label: "Carnet" },
  { id: "moi", to: "/moi", label: "Moi" },
]

export function tabOf(path) {
  if (/^\/(jouer|creer|rejoindre|partie|salle|local|robot)/.test(path)) return "jouer"
  if (path.startsWith("/ceintures")) return "ceintures"
  if (path.startsWith("/carnet")) return "carnet"
  if (/^\/(moi|club|compte|analyse)/.test(path)) return "moi"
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
          <span className="tab-icon" aria-hidden="true"><Icon name={tab.id === "carnet" ? "cards" : tab.id} /></span>
          <span className="tab-label">{tab.label}</span>
          {tab.id === "carnet" && due > 0 && <span className="tab-badge" aria-label={`${due} à réviser`}>{due}</span>}
        </Link>
      ))}
    </nav>
  )
}

// Le Fou explique quoi faire quand il n'y a rien à montrer (jamais de page vide).
// Écran vide commun (ui/EmptyState).
export { default as FouEmpty } from "../ui/EmptyState.jsx"
import FouEmpty from "../ui/EmptyState.jsx"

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

  useEffect(() => { net().then((m) => m.wakeServer()) }, [])

  async function create() {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      const room = await (await net()).createRoom({}, () => setSlow(true))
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
      const key = await (await net()).findRoom(c)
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

        <div className={`play-card join ${joining ? "open" : ""}`}>
          <button type="button" className="join-opener" onClick={joining ? undefined : openJoin} aria-expanded={joining}>
            <span className="play-icon" aria-hidden="true">{searching ? <span className="spinner" /> : <Icon name="key" size={28} />}</span>
            <span className="join-body">
              <strong>Rejoindre une salle</strong>
              <small>{searching ? "Recherche de la salle…" : "Ton ami t'a donné un code ?"}</small>
            </span>
          </button>
          <div className="join-boxes">
            <CodeBoxes ref={input} value={code} onChange={(v) => { setCode(v); setJoinError(null) }} onComplete={join} />
            {joinError && <span className="error join-error" role="alert">{joinError}</span>}
          </div>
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

