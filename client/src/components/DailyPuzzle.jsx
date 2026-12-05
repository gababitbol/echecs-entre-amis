import { useMemo, useState } from "react"
import { Chess } from "chess.js"
import GameBoard from "./GameBoard.jsx"
import { Link } from "../router.jsx"
import { lessons } from "../lessons/index.js"
import { moveLabel } from "../notation.js"
import { markActive, today } from "../progress.js"
import { sounds } from "../sounds.js"
import { t } from "../i18n/index.js"

// Le défi du jour : la position juste après l'erreur de l'adversaire dans une leçon.
// À toi de trouver le coup gagnant. Le même défi pour tout le monde, il change chaque jour.
const KEY = "dailyPuzzle"
const candidates = lessons.filter((l) => l.erreur !== undefined && l.coups[l.erreur + 1])

function pickForToday() {
  const d = today()
  let h = 0
  for (const c of d) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return candidates[h % candidates.length]
}

function readState() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY))
    return s?.date === today() ? s : null
  } catch {
    return null
  }
}

export default function DailyPuzzle() {
  const lesson = useMemo(pickForToday, [])
  const setup = useMemo(() => {
    const chess = new Chess()
    for (const san of lesson.coups.slice(0, lesson.erreur + 1)) chess.move(san)
    const fen = chess.fen()
    const last = chess.history({ verbose: true }).at(-1)
    const answer = chess.move(lesson.coups[lesson.erreur + 1])
    return { fen, last, answer, after: chess.fen() }
  }, [lesson])
  const hero = lesson.couleur === "blancs" ? "w" : "b"

  const [solved, setSolved] = useState(() => !!readState()?.solved)
  const [tries, setTries] = useState(() => readState()?.tries ?? 0)
  const [wrong, setWrong] = useState(false)

  function onMove({ from, to }) {
    if (solved) return false
    if (from === setup.answer.from && to === setup.answer.to) {
      setSolved(true)
      setWrong(false)
      markActive()
      try {
        localStorage.setItem(KEY, JSON.stringify({ date: today(), solved: true, tries }))
      } catch {
        // tant pis
      }
      if (setup.answer.san.includes("#")) sounds.end()
      else sounds.capture()
      return true
    }
    setTries((n) => n + 1)
    setWrong(true)
    sounds.move()
    return false
  }

  // Indice après 2 essais : la pièce à jouer s'allume
  const highlights = {}
  if (!solved && tries >= 2) highlights[setup.answer.from] = "good"
  if (solved) highlights[setup.answer.to] = "good"

  return (
    <section className="daily">
      <div className="section-head">
        <h2>🧩 {t("home.daily.title")}</h2>
        <span className={`side-chip ${hero}`}>{t(hero === "w" ? "school.playWhite" : "school.playBlack")}</span>
      </div>
      <div className="daily-body">
        <div className="daily-board">
          <GameBoard
            fen={solved ? setup.after : setup.fen}
            orientation={hero === "w" ? "white" : "black"}
            lastMove={solved ? { from: setup.answer.from, to: setup.answer.to } : { from: setup.last.from, to: setup.last.to }}
            movableColor={solved ? "none" : hero}
            onMove={onMove}
            highlights={highlights}
          />
        </div>
        <div className="daily-text" aria-live="polite">
          {solved ? (
            <>
              <p className="daily-win">🎉 {t("home.daily.win", { move: moveLabel(setup.answer.san, lesson.erreur + 1) })}</p>
              <p className="muted">{t("home.daily.from", { name: lesson.nom })}</p>
              <div className="daily-actions">
                <Link to={`/ecole/${lesson.id}`} className="btn primary">▶ {t("home.daily.watch")}</Link>
                <ShareResult tries={tries} />
              </div>
              <p className="muted small">{t("home.daily.tomorrow")}</p>
            </>
          ) : (
            <>
              <p className="daily-q">{t("home.daily.question")}</p>
              <p className="muted">{t("home.daily.context", { move: moveLabel(setup.last.san, lesson.erreur) })}</p>
              {wrong && <p className="daily-wrong">{tries >= 2 ? t("home.daily.hint") : t("home.daily.wrong")}</p>}
            </>
          )}
        </div>
      </div>
    </section>
  )
}

// Partager son résultat (« trouvé du premier coup ! »)
function ShareResult({ tries }) {
  const [copied, setCopied] = useState(false)
  async function share() {
    const text = t(tries === 0 ? "home.daily.shareFirst" : "home.daily.shareTries", { n: tries + 1 })
    const url = location.origin
    try {
      if (navigator.share) await navigator.share({ text, url })
      else {
        await navigator.clipboard.writeText(`${text} ${url}`)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }
    } catch {
      // partage annulé
    }
  }
  return (
    <button className="btn" onClick={share}>
      {copied ? `✓ ${t("lesson.copied")}` : `↗ ${t("home.daily.share")}`}
    </button>
  )
}
