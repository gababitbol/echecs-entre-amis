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
import { ProgressBar } from "../ui/Progress.jsx"
import { useUser, AccountCard } from "./Account.jsx"
import { accountsReady } from "../account.js"
import { getClub, freeLeft, freePerDay } from "../club.js"
import { peutAcceder } from "../abonnement.js"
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

// Les ceintures, comme au judo. En attendant les examens, la ceinture suit ta vraie
// progression : leçons regardées et cartes du carnet gagnées (audit U6).
export const BELTS = [
  { n: 1, name: "Blanche", lessons: 0, cards: 0 },
  { n: 2, name: "Jaune", lessons: 5, cards: 1 },
  { n: 3, name: "Orange", lessons: 10, cards: 3 },
  { n: 4, name: "Verte", lessons: 18, cards: 7 },
  { n: 5, name: "Bleue", lessons: 26, cards: 12 },
  { n: 6, name: "Marron", lessons: 34, cards: 20 },
  { n: 7, name: "Noire", lessons: lessons.length, cards: 30 },
]

export function beltProgress() {
  const progress = getProgress()
  const book = getBook()
  const seen = lessons.filter((l) => progress[l.id]?.vu).length
  const cards = lessons.filter((l) => cardState(book[l.id]).maitrisee).length // ceintures : cartes maîtrisées (3 étoiles)
  let current = BELTS[0]
  // au-delà de ce que l'offre ouvre (Gratuit/Élève : jaune), la ceinture se passe en examen (Club)
  for (const b of BELTS) if (seen >= b.lessons && cards >= b.cards && peutAcceder("ceinturesMax", { niveau: b.n })) current = b
  const next = BELTS.find((b) => b.n === current.n + 1)
  const ratio = next
    ? Math.min(1, (Math.min(seen, next.lessons) / Math.max(1, next.lessons) + Math.min(cards, next.cards) / Math.max(1, next.cards)) / 2)
    : 1
  return { seen, cards, current, next, ratio }
}

export function BeltsPage() {
  const { seen, cards, current, next, ratio } = beltProgress()
  // Sans le Club : on voit tout le programme, mais la ceinture orange et les suivantes se passent en examen (Club).
  const bloquee = next && !peutAcceder("ceinturesMax", { niveau: next.n })
  const nextLesson = lessons.find((l) => !getProgress()[l.id]?.vu) ?? lessons[0]
  return (
    <main className="page tab-page belts">
      <h1 className="page-title">Ceintures</h1>
      <section className="belt-hero" style={{ "--belt": `var(--belt-${current.n})` }}>
        <span className="belt-knot" aria-hidden="true" />
        <div>
          <small>Ta ceinture</small>
          <strong>{current.name}</strong>
        </div>
      </section>

      {bloquee ? (
        <section className="belt-next">
          <Paywall compact fonctionnalite="ceinturesMax" contexte={{ niveau: next.n }} onLater={() => navigate(`/ecole/${nextLesson.id}`)} laterLabel="Continuer les leçons" />
        </section>
      ) : next ? (
        <section className="belt-next">
          <p>Prochaine : <strong>ceinture {next.name.toLowerCase()}</strong></p>
          <ProgressBar value={ratio} label={`Progression vers la ceinture ${next.name.toLowerCase()}`} />
          <ul className="belt-goals">
            <li className={seen >= next.lessons ? "done" : ""}>{Math.min(seen, next.lessons)}/{next.lessons} leçons regardées</li>
            <li className={cards >= next.cards ? "done" : ""}>{Math.min(cards, next.cards)}/{next.cards} carte{next.cards > 1 ? "s" : ""} du carnet gagnée{next.cards > 1 ? "s" : ""}</li>
          </ul>
          <Link to={`/ecole/${nextLesson.id}`} className="btn primary wide">Prochaine leçon : {nextLesson.nom}</Link>
        </section>
      ) : (
        <p className="belt-next">Ceinture noire : tu as tout vu. Bravo !</p>
      )}

      <ol className="belt-list">
        {BELTS.map((b) => (
          <li key={b.n} className={`${b.n <= current.n ? "got" : ""} ${peutAcceder("ceinturesMax", { niveau: b.n }) ? "" : "locked"}`} style={{ "--belt": `var(--belt-${b.n})` }}>
            <span className="belt-swatch" aria-hidden="true" />
            <span className="belt-name">{b.name}</span>
            <small>{b.n === 1 ? "Au départ" : `${b.lessons} leçons · ${b.cards} carte${b.cards > 1 ? "s" : ""}`}{!peutAcceder("ceinturesMax", { niveau: b.n }) && " · examen Club"}</small>
          </li>
        ))}
      </ol>
      <p className="belt-note">Dans le Club : un examen pour chaque ceinture, et un diplôme à la clé (bientôt).</p>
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
