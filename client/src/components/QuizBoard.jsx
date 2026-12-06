import { useMemo, useState } from "react"
import { Chess } from "chess.js"
import GameBoard from "./GameBoard.jsx"
import { sounds } from "../sounds.js"
import { recordAttempt, niceDate, NEEDED } from "../trapbook.js"
import Paywall from "../ui/Paywall.jsx"
import { t } from "../i18n/index.js"
import { dire, direTexte } from "../fou/fou.js"
import { jokersDuJour, utiliserJoker, marquerAide, mesCartes } from "../jokers.js"

const GREEN = "--sq-good-strong"

// Le coup clé d'une leçon, à trouver soi-même sur l'échiquier.
// Utilisé quand la vidéo s'arrête (« À toi de jouer ») et pour réviser le carnet.
// onDone(result) est appelé quand c'est fini (trouvé ou « Montre-moi »).
export default function QuizBoard({ lesson, ply, title, onDone, actions }) {
  const line = useMemo(() => {
    const chess = new Chess()
    const fens = [chess.fen()]
    const steps = lesson.coups.map((san) => {
      const m = chess.move(san)
      fens.push(chess.fen())
      return { san: m.san, from: m.from, to: m.to, promotion: m.promotion, captured: !!m.captured }
    })
    return { fens, steps }
  }, [lesson])

  const expected = line.steps[ply]
  const color = ply % 2 === 0 ? "w" : "b"
  const prev = ply > 0 ? line.steps[ply - 1] : null
  const [hint, setHint] = useState(0) // 0 rien, 1 la pièce, 2 la flèche
  const [missed, setMissed] = useState(false)
  const [result, setResult] = useState(null)
  const [wallClosed, setWallClosed] = useState(false)
  const [joker, setJoker] = useState(false) // un joker est engagé sur cette position
  const [sansJoker, setSansJoker] = useState(false)

  function finish(ok) {
    // Gratuit : le carnet garde 3 cartes (règle dans recordAttempt → peutAcceder)
    const r = recordAttempt(lesson.id, ok)
    const plein = !!r.full
    setResult(r)
    if (!plein) onDone?.(r) // mur payant : la suite attend que l'élève ferme le mur
  }

  function onMove({ from, to, promotion }) {
    if (result) return false
    const ok = from === expected.from && to === expected.to && (!expected.promotion || promotion === expected.promotion)
    if (ok) {
      if (expected.san.includes("#")) sounds.end()
      else if (expected.san.includes("+")) sounds.check()
      else if (expected.captured) sounds.capture()
      else sounds.move()
      if (!missed && hint === 0) dire(expected.san.includes("#") ? "mat" : "beauCoup")
      finish(!missed && hint === 0)
      return true
    }
    sounds.capture()
    if (!missed) dire("rate")
    setMissed(true)
    setHint((h) => Math.min(2, h + 1))
    return false
  }

  const highlights = {}
  const arrows = []
  if (result) highlights[expected.to] = "good"
  else {
    if (hint >= 1) highlights[expected.from] = "good"
    if (hint >= 2) arrows.push({ from: expected.from, to: expected.to, color: GREEN })
  }

  return (
    <div className="quiz">
      <div className="quiz-head">
        <strong>{title ?? t("quiz.title")}</strong>
        <span>{t(color === "w" ? "quiz.white" : "quiz.black")}</span>
      </div>
      <div className="quiz-board">
        <GameBoard
          fen={result ? line.fens[ply + 1] : line.fens[ply]}
          orientation={lesson.couleur === "blancs" ? "white" : "black"}
          lastMove={result ? { from: expected.from, to: expected.to } : prev ? { from: prev.from, to: prev.to } : null}
          movableColor={result ? "none" : color}
          onMove={onMove}
          arrows={arrows}
          highlights={highlights}
        />
      </div>
      {result?.full && wallClosed ? (
        <div className={`quiz-result ${result.ok ? "good" : "bad"}`}><p>{result.ok ? "Bien joué ! (sans carte : ton carnet gratuit est plein)" : "Raté, mais tu as vu le coup."}</p></div>
      ) : result?.full ? (
        <Paywall compact fonctionnalite="cartesCarnet" onLater={() => { setWallClosed(true); onDone?.(result) }} laterLabel="Continuer sans carte" />
      ) : result ? (
        <ResultLine result={result} />
      ) : sansJoker ? (
        <Paywall compact fonctionnalite="jokersParJour" contexte={{ nombre: jokersDuJour().used }} onLater={() => setSansJoker(false)} laterLabel="Je cherche seul" />
      ) : (
        <p className={`quiz-msg ${missed ? "bad" : ""}`}>
          {missed ? (hint >= 2 ? t("quiz.wrong2") : t("quiz.wrong1")) : t("quiz.find")}
        </p>
      )}
      <div className="quiz-actions">
        {!result && hint < 2 && <JokerQuiz lesson={lesson} joue={joker} onJoker={() => {
          // 1 joker = toute l'aide sur cette position : la phrase du Fou, puis la pièce, puis la flèche
          if (!joker) {
            if (!utiliserJoker()) { dire("jokers"); setSansJoker(true); return }
            setJoker(true)
            const carte = mesCartes().find((c) => c.id === lesson.id)
            if (carte) marquerAide(carte.id)
            direTexte(carte ? `Psst… ça me rappelle ta carte « ${carte.nom} ».` : "Psst… regarde bien la pièce qui va s'allumer.")
            setMissed(true)
            return
          }
          setHint((h) => h + 1)
        }} />}
        {!result && (
          <button className="btn small ghost" onClick={() => finish(false)}>{t("quiz.show")}</button>
        )}
        {actions?.(result)}
      </div>
    </div>
  )
}

export function ResultLine({ result }) {
  const pips = Array.from({ length: NEEDED }, (_, i) => <span key={i} className={`star ${i < result.wins ? "on" : ""}`}>★</span>)
  let text
  if (!result.ok) text = t("quiz.res.missed", { date: niceDate(result.next) })
  else if (result.justEarned) text = t("quiz.res.earned")
  else if (result.maitrisee) text = t("quiz.res.kept", { date: niceDate(result.next) })
  else if (result.counted) text = t("quiz.res.progress", { n: result.wins, total: NEEDED, date: niceDate(result.next) })
  else text = t("quiz.res.early", { date: niceDate(result.next) })
  return (
    <div className={`quiz-result ${result.ok ? "good" : "bad"} ${result.justEarned ? "earned" : ""}`}>
      <strong>{result.ok ? (result.justEarned ? "🃏 " : "✓ ") + t(result.justEarned ? "quiz.cardWon" : "quiz.bravo") : t("quiz.notThisTime")}</strong>
      <span className="pips">{pips}</span>
      <small>{text}</small>
    </div>
  )
}

function JokerQuiz({ joue, onJoker }) {
  const j = jokersDuJour()
  return (
    <button className="btn small joker-quiz" onClick={onJoker}>
      🃏 {joue ? "Joker : aide suivante" : `Joker${j.restants === Infinity ? "" : ` (${j.restants})`}`}
    </button>
  )
}
