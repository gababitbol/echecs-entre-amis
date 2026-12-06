import { useState } from "react"
import { Link, navigate } from "../router.jsx"
import { lessons, getLesson } from "../lessons/index.js"
import { getBook, cardState, dueIds, keyPly, niceDate, RARITY, NEEDED, carteOuverte } from "../trapbook.js"
import Paywall from "../ui/Paywall.jsx"
import posters from "../posters.json"
import QuizBoard from "./QuizBoard.jsx"
import { t } from "../i18n/index.js"
import { jokersDuJour, PHRASE_CARNET } from "../jokers.js"
import { replique } from "../fou/fou.js"

// Le carnet de pièges : toutes les cartes, celles à réviser aujourd'hui en premier.
export default function Carnet() {
  const book = getBook()
  const due = dueIds().map(getLesson).filter(Boolean)
  const earned = lessons.filter((l) => cardState(book[l.id]).earned).length
  const [vide] = useState(() => replique("vide"))

  return (
    <main className="page carnet wide">
      <h1>{t("book.title")}</h1>
      <JokersDuJour />
      <p className="home-tagline">{PHRASE_CARNET}</p>

      <div className="school-progress">
        <div className="bar"><span style={{ width: `${(earned / lessons.length) * 100}%` }} /></div>
        <small>{t("book.stats", { n: earned, total: lessons.length })}</small>
      </div>

      {due.length > 0 ? (
        <section className="due">
          <h2>{t("book.due", { n: due.length })}</h2>
          <button className="btn primary wide" onClick={() => navigate(`/carnet/${due[0].id}`)}>
            🧠 {t("book.reviewAll", { n: due.length })}
          </button>
        </section>
      ) : (
        <p className="book-empty">{Object.keys(book).length ? t("book.nothingDue") : <>« {vide} » {t("book.howTo")}</>}</p>
      )}

      <div className="card-grid">
        {lessons.map((l) => <Card key={l.id} lesson={l} state={cardState(book[l.id])} paid={!!book[l.id] && !carteOuverte(l.id, book)} />)}
      </div>
    </main>
  )
}

function Card({ lesson, state, paid }) {
  const rarity = RARITY[lesson.niveau] ?? "commun"
  const poster = posters[lesson.id]
  // carte gagnée pendant un abonnement, puis retour en Gratuit : visible mais verrouillée
  const to = paid ? "/club?offre=eleve" : state.due ? `/carnet/${lesson.id}` : `/ecole/${lesson.id}`
  const cls = state.earned ? "earned" : state.started ? "started" : "locked"
  return (
    <Link to={to} className={`card ${rarity} ${cls} ${paid ? "paid" : ""}`} aria-label={paid ? `${lesson.nom} : carte verrouillée, à rouvrir avec Élève` : undefined}>
      <span className="card-art" style={poster ? { backgroundImage: `url(${poster})` } : undefined}>
        {paid && <span className="card-due">Élève</span>}
        {!state.started && <span className="card-q">?</span>}
        {state.due && <span className="card-due">{t("book.toReview")}</span>}
      </span>
      <span className="card-body">
        <small className="card-rarity">{t(`book.rarity.${rarity}`)}</small>
        <strong>{lesson.nom}</strong>
        <span className="pips" role="img" aria-label={`Maîtrise : ${state.etoiles} étoile${state.etoiles > 1 ? "s" : ""} sur ${NEEDED}`}>
          {Array.from({ length: NEEDED }, (_, i) => <span key={i} className={`star ${i < state.etoiles ? "on" : ""}`}>★</span>)}
        </span>
        {state.started && !state.due && state.next && (
          <small className="card-next">{state.earned ? t("book.nextKeep", { date: niceDate(state.next) }) : t("book.next", { date: niceDate(state.next) })}</small>
        )}
      </span>
    </Link>
  )
}

// « Tes jokers aujourd'hui : 2 / 3 »
function JokersDuJour() {
  const j = jokersDuJour()
  return (
    <div className="jokers-jour">
      <span className="jokers-ico" aria-hidden="true">🃏</span>
      <strong>Tes jokers aujourd'hui : {j.max === Infinity ? "illimités" : `${j.restants} / ${j.max}`}</strong>
    </div>
  )
}

// Révision d'une carte : la position juste avant le coup clé, sans vidéo.
export function Review({ id }) {
  const lesson = getLesson(id)
  const [done, setDone] = useState(false)
  if (!lesson) return <Carnet />
  if (getBook()[id] && !carteOuverte(id)) {
    return <main className="page review"><Paywall fonctionnalite="cartesCarnet" onLater={() => navigate("/carnet")} laterLabel="Retour au carnet" /></main>
  }
  const nextDue = () => dueIds().filter((x) => x !== id)[0]

  return (
    <main className="page review">
      <Link to="/carnet" className="back-link">← {t("book.title")}</Link>
      <h1>{lesson.nom}</h1>
      <p className="home-tagline">{lesson.accroche}</p>
      <QuizBoard
        key={id}
        lesson={lesson}
        ply={keyPly(lesson)}
        onDone={() => setDone(true)}
        actions={() => done && (
          nextDue()
            ? <button className="btn primary small" onClick={() => navigate(`/carnet/${nextDue()}`)}>{t("book.nextCard")} →</button>
            : <button className="btn primary small" onClick={() => navigate("/carnet")}>{t("book.back")}</button>
        )}
      />
      {done && <p className="review-tip"><Link to={`/ecole/${lesson.id}`}>▶ {t("book.rewatch")}</Link></p>}
    </main>
  )
}
