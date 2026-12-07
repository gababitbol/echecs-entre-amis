import { lazy, Suspense, useEffect, useState } from "react"
import { Link, navigate } from "../router.jsx"
// Le module des salles (socket.io) est chargé seulement sur la page Jouer.
const net = () => import("../net.js")
import FouImg from "../fou/FouImg.jsx"
import { bilan } from "../historique.js"
import { lessons } from "../lessons/index.js"
import { getProgress } from "../progress.js"
import { getBook, cardState, dueIds } from "../trapbook.js"
import LessonTile from "./LessonTile.jsx"
import Icon from "./Icons.jsx"
import { useUser, AccountCard } from "./Account.jsx"
import { accountsReady } from "../account.js"
import { getClub, freeLeft, freePerDay } from "../club.js"
import Paywall from "../ui/Paywall.jsx"
import Sheet from "../ui/Sheet.jsx"
// chargés seulement à l'ouverture de la fenêtre (salles = socket.io, Fou = moteur)
const RoomOptions = lazy(() => import("./CreateRoom.jsx").then((m) => ({ default: m.RoomOptions })))
const FouOptions = lazy(() => import("./RobotGame.jsx").then((m) => ({ default: m.FouOptions })))

// Les 5 onglets du site (barre en bas sur téléphone, à gauche sur ordinateur).
export const TABS = [
  { id: "videos", to: "/", label: "Vidéos" },
  { id: "jouer", to: "/jouer", label: "Jouer" },
  { id: "ceintures", to: "/ceintures", label: "Ceintures" },
  { id: "carnet", to: "/carnet", label: "Mes jokers" },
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

// ♟️ Jouer : le Fou qui attend, 3 grandes cartes illustrées, ma dernière partie et mon bilan.
// « Jouer avec un ami » crée la salle en un seul tap ; « Rejoindre » ouvre son propre écran (grand champ de code).
const RES = { victoire: "Victoire", defaite: "Défaite", nul: "Nulle" }
const ilYa = (t) => {
  const m = Math.round((Date.now() - t) / 60000)
  if (m < 60) return m <= 1 ? "à l'instant" : `il y a ${m} min`
  const h = Math.round(m / 60)
  if (h < 24) return `il y a ${h} h`
  const j = Math.round(h / 24)
  return j === 1 ? "hier" : `il y a ${j} jours`
}
export function PlayPage() {
  // fenêtre du bas ouverte : "ami" (options de la salle) ou "fou" (niveau, couleur, temps)
  const [sheet, setSheet] = useState(null)
  const b = bilan()

  useEffect(() => { net().then((m) => m.wakeServer()) }, [])

  return (
    <main className="page tab-page play">
      <h1 className="page-title">Jouer</h1>

      <section className="play-hero">
        <FouImg humeur="moqueur" size={112} className="play-hero-fou" />
        <p className="play-bulle">{b.total ? "Alors, on remet ça ? J'ai les grelots qui chauffent !" : "Une partie ? Choisis ton adversaire. Moi, je suis prêt !"}</p>
      </section>

      <div className="play-big-list">
        <button className="play-big ami" onClick={() => setSheet("ami")}>
          <span className="play-art" aria-hidden="true">
            <span className="play-art-icon"><Icon name="handshake" size={44} /></span>
          </span>
          <span className="play-big-txt">
            <strong>Jouer avec un ami</strong>
            <small>Tu reçois un code à 4 chiffres à lui envoyer.</small>
          </span>
        </button>

        <button className="play-big rejoindre" onClick={() => navigate("/rejoindre")}>
          <span className="play-art" aria-hidden="true">
            <span className="play-art-code"><i>4</i><i>7</i><i /><i /></span>
          </span>
          <span className="play-big-txt">
            <strong>Rejoindre une salle</strong>
            <small>Ton ami t'a envoyé un code ? Tape-le ici.</small>
          </span>
        </button>

        <button className="play-big fou" onClick={() => setSheet("fou")}>
          <span className="play-art" aria-hidden="true"><FouImg humeur="mdr" size={104} /></span>
          <span className="play-big-txt">
            <strong>Jouer contre le Fou</strong>
            <small>5 niveaux, du Fou endormi au Fou diabolique.</small>
          </span>
        </button>
      </div>

      {b.total > 0 && (
        <section className="play-stats" aria-label="Mes parties">
          <h2 className="section-title">Mes parties</h2>
          <div className="play-bilan">
            <span className="win"><strong>{b.victoires}</strong><small>victoire{b.victoires > 1 ? "s" : ""}</small></span>
            <span><strong>{b.nuls}</strong><small>nulle{b.nuls > 1 ? "s" : ""}</small></span>
            <span className="loss"><strong>{b.defaites}</strong><small>défaite{b.defaites > 1 ? "s" : ""}</small></span>
          </div>
          <p className={`play-derniere ${b.derniere.resultat}`}>
            <span className="tag">{RES[b.derniere.resultat]}</span>
            Dernière partie : contre {b.derniere.mode === "fou" ? b.derniere.adversaire : "un ami"}, {ilYa(b.derniere.date)}
            {b.derniere.coups ? ` · ${Math.ceil(b.derniere.coups / 2)} coups` : ""}
          </p>
        </section>
      )}

      <button className="play-local" onClick={() => navigate("/local")}>
        <Icon name="phone" size={18} /> À deux sur ce téléphone
      </button>

      {sheet && (
        <Sheet label={sheet === "ami" ? "Jouer avec un ami" : "Jouer contre le Fou"} onClose={() => setSheet(null)}>
          <div className="sheet-body play-sheet">
            <div className="play-sheet-head">
              {sheet === "ami" ? <span className="play-art-icon" aria-hidden="true"><Icon name="handshake" size={30} /></span> : <FouImg humeur="mdr" size={56} />}
              <p className="sheet-title">{sheet === "ami" ? "Jouer avec un ami" : "Jouer contre le Fou"}</p>
            </div>
            <Suspense fallback={<div className="play-sheet-wait"><span className="spinner" /></div>}>{sheet === "ami" ? <RoomOptions /> : <FouOptions />}</Suspense>
          </div>
        </Sheet>
      )}
    </main>
  )
}
