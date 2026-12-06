import { Link } from "../router.jsx"
import { lessons } from "../lessons/index.js"
import { getProgress } from "../progress.js"
import { getBook, cardState, dueIds } from "../trapbook.js"
import LessonTile from "./LessonTile.jsx"

// Les 5 onglets du site (barre en bas sur téléphone, à gauche sur ordinateur).
export const TABS = [
  { id: "videos", to: "/", icon: "🎬", label: "Vidéos" },
  { id: "jouer", to: "/jouer", icon: "♟️", label: "Jouer" },
  { id: "ceintures", to: "/ceintures", icon: "🥋", label: "Ceintures" },
  { id: "analyse", to: "/analyse", icon: "🔍", label: "Analyse" },
  { id: "moi", to: "/moi", icon: "👤", label: "Moi" },
]

export function tabOf(path) {
  if (/^\/(jouer|creer|rejoindre|salle|local)/.test(path)) return "jouer"
  if (path.startsWith("/ceintures")) return "ceintures"
  if (path.startsWith("/analyse")) return "analyse"
  if (/^\/(moi|carnet)/.test(path)) return "moi"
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
          <span className="tab-icon" aria-hidden="true">{tab.icon}</span>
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

// 🎬 Vidéos : en attendant le fil en swipe (étape 3), toutes les leçons.
export function VideosPage() {
  const progress = getProgress()
  return (
    <main className="page tab-page wide">
      <h1 className="page-title">Vidéos</h1>
      <p className="page-sub">Une leçon d'échecs en 1 minute. Choisis, regarde, puis rejoue le coup.</p>
      <div className="tile-grid">
        {lessons.map((l) => <LessonTile key={l.id} lesson={l} state={progress[l.id]} />)}
      </div>
    </main>
  )
}

// ♟️ Jouer : trois grosses cartes.
export function PlayPage() {
  return (
    <main className="page tab-page">
      <h1 className="page-title">Jouer</h1>
      <div className="play-cards">
        <Link to="/creer" className="play-card primary">
          <span className="play-icon" aria-hidden="true">➕</span>
          <span><strong>Créer une salle</strong><small>Joue avec un ami. Tu reçois un code à lui envoyer.</small></span>
        </Link>
        <Link to="/rejoindre" className="play-card">
          <span className="play-icon" aria-hidden="true">🔑</span>
          <span><strong>Rejoindre une salle</strong><small>Ton ami t'a donné un code ?</small></span>
        </Link>
        <div className="play-card soon" aria-disabled="true">
          <span className="play-icon" aria-hidden="true">🤖</span>
          <span><strong>Jouer contre le Fou</strong><small>Entraîne-toi contre le robot, à ton niveau. Bientôt.</small></span>
        </div>
      </div>
      <Link to="/local" className="quiet-link">Jouer à deux sur ce téléphone</Link>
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
        action={<Link to="/" className="btn primary wide">🎬 Regarder une vidéo</Link>}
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
        action={<Link to="/" className="btn primary wide">🎬 En attendant, une vidéo</Link>}
      />
    </main>
  )
}

export function MePage() {
  const book = getBook()
  const earned = lessons.filter((l) => cardState(book[l.id]).earned).length
  const due = dueIds().length
  const seen = Object.values(getProgress()).filter((p) => p.vu).length
  return (
    <main className="page tab-page">
      <h1 className="page-title">Moi</h1>
      <div className="me-stats">
        <div><strong>{seen}</strong><small>vidéos vues</small></div>
        <div><strong>{earned}</strong><small>cartes gagnées</small></div>
        <div><strong>{due}</strong><small>à réviser</small></div>
      </div>
      <Link to="/carnet" className="play-card primary">
        <span className="play-icon" aria-hidden="true">🃏</span>
        <span><strong>Mon carnet de pièges</strong><small>{due ? `${due} carte${due > 1 ? "s" : ""} à réviser aujourd'hui.` : "Tes cartes à gagner et à réviser."}</small></span>
      </Link>
      <div className="play-card soon" aria-disabled="true">
        <span className="play-icon" aria-hidden="true">⭐</span>
        <span><strong>Club Fou du Roi</strong><small>Toutes les vidéos sans limite. Bientôt.</small></span>
      </div>
    </main>
  )
}
