import { useEffect, useMemo, useRef, useState } from "react"
import { Chess } from "chess.js"
import GameBoard from "./GameBoard.jsx"
import { Link, navigate } from "../router.jsx"
import { lessons, getLesson } from "../lessons/index.js"
import { moveLabel } from "../notation.js"
import { saveProgress } from "../progress.js"
import { speak, stopSpeaking, canSpeak } from "../speech.js"
import { sounds } from "../sounds.js"
import { t } from "../i18n/index.js"
import videos from "../videos.json"
import posters from "../posters.json"
import { videoUrl, videoFailed } from "../media.js"
import QuizBoard from "./QuizBoard.jsx"
import { recordAttempt } from "../trapbook.js"
import { countView } from "../club.js"
import { peutAcceder, leconDuJour } from "../abonnement.js"
import Paywall from "../ui/Paywall.jsx"
import VideoControls, { savedPosition, savePosition } from "../ui/VideoControls.jsx"
import Level from "./Level.jsx"
import EmptyState from "../ui/EmptyState.jsx"

const GREEN = "--sq-good-strong"

// Une leçon : d'abord la « vidéo » (les coups se jouent seuls, avec flèches,
// sous-titres et voix), puis « À toi » (tu rejoues les coups du camp gagnant).
export default function Lesson({ id }) {
  const lesson = getLesson(id)
  if (!lesson) {
    return (
      <main className="page form-page">
        <EmptyState title={t("school.notFound")} text="Elle a peut-être changé de nom. Toutes les leçons sont ici :" action={<Link to="/lecons" className="btn primary wide">{t("school.back")}</Link>} />
      </main>
    )
  }
  return <LessonPlayer key={id} lesson={lesson} />
}

function LessonPlayer({ lesson }) {
  const [mode, setMode] = useState("video") // "video" | "practice"
  const [allowed] = useState(() => peutAcceder("toutesLesLecons", { id: lesson.id, lessons }))
  useEffect(() => { if (allowed) countView(lesson.id) }, [allowed, lesson.id])

  // Positions après chaque demi-coup (calculées une seule fois)
  const line = useMemo(() => {
    const chess = new Chess()
    const start = chess.fen()
    const steps = lesson.coups.map((san) => {
      const m = chess.move(san)
      return { san: m.san, from: m.from, to: m.to, promotion: m.promotion, fen: chess.fen(), captured: !!m.captured }
    })
    return { start, steps }
  }, [lesson])

  const hero = lesson.couleur === "blancs" ? "w" : "b"
  const index = lessons.findIndex((l) => l.id === lesson.id)
  const next = lessons[index + 1]

  return (
    <main className="game-layout lesson-layout">
      <div className="board-column lesson">
        <div className="lesson-head">
          <Link to="/lecons" className="back-link">← {t("school.title")}</Link>
          <h1>{lesson.nom}</h1>
          <p className="lesson-meta">
            <span className={`side-chip ${hero}`}>{t(hero === "w" ? "school.playWhite" : "school.playBlack")}</span>
            <span>{lesson.ouverture}</span>
            <Level value={lesson.niveau} />
          </p>
        </div>

        {/* Une seule action : la vidéo. « À toi » arrive à la fin (audit U7). */}
        {mode === "practice" && (
          <button className="link-back" onClick={() => setMode("video")}>← {t("lesson.watch")} la vidéo</button>
        )}

        {mode === "video" && videos[lesson.id] && !allowed ? (
          <Paywall compact fonctionnalite="toutesLesLecons" onLater={() => navigate(`/ecole/${leconDuJour(lessons).id}`)} laterLabel="Voir la leçon du jour" />
        ) : mode === "video" && videos[lesson.id] ? (
          <MotionVideo lesson={lesson} marks={videos[lesson.id]} next={next} onPractice={() => setMode("practice")} />
        ) : mode === "video" ? (
          <VideoMode lesson={lesson} line={line} hero={hero} next={next} onPractice={() => setMode("practice")} />
        ) : (
          <PracticeMode lesson={lesson} line={line} hero={hero} next={next} onWatch={() => setMode("video")} />
        )}
      </div>
    </main>
  )
}

// ---------------- Vraie vidéo (motion design + voix) ----------------

// Deux versions de chaque vidéo : normale et lente (×0,5 : les coups vont deux fois
// moins vite mais la voix garde sa vitesse). En changeant de vitesse, on reprend au
// début du passage en cours dans l'autre version.
function MotionVideo({ lesson, marks, next, onPractice }) {
  const ref = useRef(null)
  const [slow, setSlow] = useState(() => readPref("lessonSlow", false) && !!marks.l)
  const [, setRetry] = useState(0)
  const [broken, setBroken] = useState(false)
  const [ended, setEnded] = useState(false)
  const [started, setStarted] = useState(false)
  const resume = useRef(null) // { time, play } à appliquer quand l'autre vidéo est prête
  const posKey = `${lesson.id}${slow ? "-lent" : ""}`
  const src = videoUrl(posKey)
  // Reprendre où on s'était arrêté : on garde la position en quittant la page
  // (seulement si la vidéo a été lancée : sinon on garderait « 0 » et on perdrait l'ancienne position)
  const played = useRef(false)
  useEffect(() => {
    const v = ref.current
    played.current = false
    const keep = () => v && played.current && savePosition(posKey, v.currentTime, v.duration)
    window.addEventListener("pagehide", keep)
    // vidéo déjà en cache : ses métadonnées peuvent arriver avant l'écouteur
    if (v && v.readyState >= 1) restore()
    return () => { keep(); window.removeEventListener("pagehide", keep) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posKey])

  function restore() {
    const v = ref.current
    const t = savedPosition(posKey)
    if (v && t > 0 && t < (v.duration || Infinity) - 3 && v.currentTime < 0.5) v.currentTime = t
  }

  // « À toi de jouer » : la vidéo s'arrête et l'échiquier s'ouvre. [demi-coup, réflexion, coup] en s.
  const quiz = (slow ? marks.ql : marks.q) ?? []
  const [asking, setAsking] = useState(null)
  const answered = useRef(new Set())
  const resumeTimer = useRef(null)
  useEffect(() => () => clearTimeout(resumeTimer.current), [])

  // Point doré touché : on se place juste avant le moment « À toi de jouer », il se déclenche tout seul.
  function goToMarker(think) {
    const v = ref.current
    if (!v) return
    const q = quiz.find((x) => x[1] === think)
    if (q) answered.current.delete(q[0])
    v.currentTime = Math.max(0, think - 1.5)
    v.play().catch(() => {})
  }

  function onTime() {
    const v = ref.current
    if (!v || asking) return
    for (const q of quiz) {
      const [ply, think, start] = q
      if (v.currentTime < think - 0.5) answered.current.delete(ply)
      else if (!answered.current.has(ply) && v.currentTime >= think + 0.4 && v.currentTime < start) {
        v.pause()
        setAsking(q)
        return
      }
    }
  }

  function continueVideo() {
    clearTimeout(resumeTimer.current)
    const v = ref.current
    const q = asking
    setAsking(null)
    if (!v || !q) return
    answered.current.add(q[0])
    v.currentTime = q[2]
    v.play().catch(() => {})
  }

  function changeSpeed(toSlow) {
    if (toSlow === slow || (toSlow && !marks.l)) return
    const v = ref.current
    const from = slow ? marks.l : marks.n
    const to = toSlow ? marks.l : marks.n
    let seg = 0
    if (v) for (let i = 0; i < from.length; i++) if (v.currentTime >= from[i] - 0.05) seg = i
    resume.current = { time: v && v.currentTime > 0.3 ? to[seg] : 0, play: v ? !v.paused : false }
    setSlow(toSlow)
    writePref("lessonSlow", toSlow)
  }

  function onLoaded() {
    const v = ref.current
    const r = resume.current
    if (v && !r) { restore(); return }
    if (!v) return
    v.currentTime = r.time
    if (r.play) v.play().catch(() => {})
    resume.current = null
  }

  return (
    <>
      <div className="motion-video">
        {/* Lecteur maison : pas de menu natif (téléchargement), un grand bouton lecture (audit U5) */}
        <video
          ref={ref}
          key={src}
          src={src}
          poster={posters[lesson.id]}
          className={asking ? "under-quiz" : undefined}
          playsInline
          preload="metadata"
          controlsList="nodownload noplaybackrate"
          disablePictureInPicture
          disableRemotePlayback
          onContextMenu={(e) => e.preventDefault()}
          onLoadedMetadata={onLoaded}
          onError={() => { if (videoFailed(`${lesson.id}${slow ? "-lent" : ""}`)) setRetry((n) => n + 1); else setBroken(true) }}
          onCanPlay={() => setBroken(false)}
          onTimeUpdate={onTime}
          onPlay={() => { setEnded(false); setStarted(true); played.current = true }}
          onPause={() => { const v = ref.current; if (v && played.current) savePosition(posKey, v.currentTime, v.duration) }}
          onEnded={() => {
            setEnded(true)
            savePosition(posKey, 0, 0)
            saveProgress(lesson.id, { vu: true })
          }}
        />
        {broken && (
          <div className="feed-error" role="alert">
            <strong>La vidéo ne charge pas.</strong>
            <span>Vérifie ta connexion, puis réessaie.</span>
            <button className="btn primary" onClick={() => { setBroken(false); ref.current?.load() }}>Réessayer</button>
          </div>
        )}
        <VideoControls key={src} videoRef={ref} markers={quiz.map((q) => q[1])} onMarker={goToMarker} hidden={!!asking || broken} started={started} />
        {asking && (
          <div className="quiz-overlay">
            <QuizBoard
              key={asking[0]}
              lesson={lesson}
              ply={asking[0]}
              onDone={() => { resumeTimer.current = setTimeout(continueVideo, 4000) }}
              actions={(r) => r && <button className="btn primary small" onClick={continueVideo}>▶ {t("quiz.continue")}</button>}
            />
          </div>
        )}
      </div>

      {marks.l && !asking && (
        <button className={`speed-pill ${slow ? "on" : ""}`} aria-pressed={slow} onClick={() => changeSpeed(!slow)} title={t("lesson.speed")}>
          ×0,5 · {t("lesson.speedSlow")}
        </button>
      )}

      {ended && (
        <div className="panel lesson-end">
          <p className="panel-title big">{t(`lesson.end.${lesson.fin}`)}</p>
          <div className="panel-actions">
            <button className="btn primary" onClick={onPractice}>♟ {t("lesson.practiceNow")}</button>
            <button className="btn" onClick={() => { const v = ref.current; if (v) { v.currentTime = 0; v.play() } }}>↺ {t("lesson.replay")}</button>
            <ShareButton lesson={lesson} />
          </div>
          {next && (
            <Link to={`/ecole/${next.id}`} className="next-lesson">
              <span className="next-img" style={posters[next.id] ? { backgroundImage: `url(${posters[next.id]})` } : undefined} />
              <span>
                <small>{t("lesson.next")}</small>
                <strong>{next.nom}</strong>
                <small>{next.accroche}</small>
              </span>
              <span className="next-arrow">→</span>
            </Link>
          )}
        </div>
      )}
    </>
  )
}

// Partager la leçon (menu de partage du téléphone, sinon copie du lien)
function ShareButton({ lesson }) {
  const [copied, setCopied] = useState(false)
  async function share() {
    const url = `${location.origin}/ecole/${lesson.id}`
    const text = t("lesson.shareText", { name: lesson.nom })
    try {
      if (navigator.share) await navigator.share({ title: lesson.nom, text, url })
      else {
        await navigator.clipboard.writeText(`${text} ${url}`)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }
    } catch {
      // partage annulé : rien à faire
    }
  }
  return (
    <button className="btn" onClick={share}>
      {copied ? `✓ ${t("lesson.copied")}` : `↗ ${t("lesson.share")}`}
    </button>
  )
}

// ---------------- Mode vidéo ----------------

function VideoMode({ lesson, line, hero, next, onPractice }) {
  const n = line.steps.length
  const [step, setStep] = useState(-1) // -1 = l'idée, avant le premier coup
  const [playing, setPlaying] = useState(false)
  const [finished, setFinished] = useState(false)
  const [voiceOn, setVoiceOn] = useState(() => readPref("lessonVoice", true))
  const [speed, setSpeed] = useState(() => readPref("lessonSpeed", 1))
  const started = useRef(false)

  const text = step === -1 ? lesson.idee : lesson.explications[String(step)] ?? ""

  // Lecture automatique : on attend la fin de la voix (ou un délai), puis coup suivant
  useEffect(() => {
    if (!playing) return
    let cancelled = false
    let timer
    const goNext = () => {
      if (cancelled) return
      timer = setTimeout(() => {
        if (cancelled) return
        if (step < n - 1) setStep((s) => s + 1)
        else {
          setPlaying(false)
          setFinished(true)
          saveProgress(lesson.id, { vu: true })
        }
      }, 450 / speed)
    }
    if (voiceOn && canSpeak && text) {
      const stop = speak(text, goNext, speed)
      return () => {
        cancelled = true
        clearTimeout(timer)
        stop?.()
        stopSpeaking()
      }
    }
    const ms = text ? Math.max(1800, text.length * 55) : 1100
    timer = setTimeout(goNext, ms / speed)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [playing, step, voiceOn, speed, text, n, lesson.id])

  // Son à chaque coup joué
  useEffect(() => {
    if (step < 0 || !started.current) return
    const s = line.steps[step]
    if (s.san.includes("#")) sounds.end()
    else if (s.san.includes("+")) sounds.check()
    else if (s.captured) sounds.capture()
    else sounds.move()
  }, [step, line])

  useEffect(() => () => stopSpeaking(), [])

  function go(to) {
    started.current = true
    stopSpeaking()
    setFinished(false)
    setStep(Math.max(-1, Math.min(n - 1, to)))
  }
  function togglePlay() {
    started.current = true
    if (playing) {
      setPlaying(false)
      stopSpeaking()
      return
    }
    if (finished || step === n - 1) {
      setFinished(false)
      setStep(-1)
    }
    setPlaying(true)
  }
  function toggleVoice() {
    const v = !voiceOn
    setVoiceOn(v)
    writePref("lessonVoice", v)
    if (!v) stopSpeaking()
  }
  function changeSpeed() {
    const s = speed === 1 ? 1.5 : speed === 1.5 ? 0.75 : 1
    setSpeed(s)
    writePref("lessonSpeed", s)
  }

  const cur = step >= 0 ? line.steps[step] : null
  const arrows = (lesson.fleches[String(step)] ?? []).map((a) => ({ from: a.slice(0, 2), to: a.slice(2, 4) }))
  const highlights = {}
  if (step === lesson.erreur) highlights[cur.to] = "bad"
  if (lesson.erreur !== undefined && step === lesson.erreur + 1) highlights[cur.to] = "good"

  let mark = null
  if (step === lesson.erreur) mark = <span className="mark bad">??</span>
  else if (lesson.erreur !== undefined && step === lesson.erreur + 1) mark = <span className="mark good">!</span>

  return (
    <>
      <div className="board-wrap">
        <GameBoard
          fen={cur ? cur.fen : line.start}
          orientation={hero === "w" ? "white" : "black"}
          lastMove={cur ? { from: cur.from, to: cur.to } : null}
          movableColor="none"
          onMove={() => false}
          arrows={arrows}
          highlights={highlights}
        />
        {step === -1 && !playing && !finished && (
          <button className="big-play" onClick={togglePlay} aria-label={t("lesson.play")}>
            <span>▶</span>
            <small>{lesson.accroche}</small>
          </button>
        )}
        {finished && (
          <div className="board-overlay">
            <div className="panel lesson-end">
              <p className="panel-title big">{t(`lesson.end.${lesson.fin}`)}</p>
              <p>{lesson.conclusion}</p>
              <p className="defense"><strong>{t("lesson.defense")}</strong> {lesson.defense}</p>
              <div className="panel-actions">
                <button className="btn primary" onClick={onPractice}>♟ {t("lesson.practiceNow")}</button>
                <button className="btn" onClick={() => go(-1)}>↺ {t("lesson.replay")}</button>
                {next && <Link to={`/ecole/${next.id}`} className="btn ghost">{t("lesson.next")} →</Link>}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="caption" aria-live="polite">
        <div className="caption-move">
          {cur ? <>{moveLabel(cur.san, step)} {mark}</> : <span className="caption-tag">{t("lesson.idea")}</span>}
        </div>
        <p className="caption-text">{text || " "}</p>
      </div>

      <Timeline n={n} step={step} erreur={lesson.erreur} onSeek={(i) => { setPlaying(false); go(i) }} />

      <div className="player-controls">
        <button className="btn icon" onClick={() => { setPlaying(false); go(-1) }} aria-label={t("lesson.start")}>⏮</button>
        <button className="btn icon" onClick={() => { setPlaying(false); go(step - 1) }} aria-label={t("lesson.prev")}>◀</button>
        <button className="btn primary icon play" onClick={togglePlay} aria-label={playing ? t("lesson.pause") : t("lesson.play")}>
          {playing ? "⏸" : "▶"}
        </button>
        <button className="btn icon" onClick={() => { setPlaying(false); go(step + 1) }} aria-label={t("lesson.nextMove")}>▶︎|</button>
        <button className="btn icon" onClick={() => { setPlaying(false); go(n - 1) }} aria-label={t("lesson.end")}>⏭</button>
        <span className="spacer" />
        {canSpeak && (
          <button className={`btn small ${voiceOn ? "on" : ""}`} onClick={toggleVoice}>
            {voiceOn ? "🔊" : "🔇"} {t("lesson.voice")}
          </button>
        )}
        <button className="btn small" onClick={changeSpeed}>×{speed}</button>
      </div>
    </>
  )
}

function Timeline({ n, step, erreur, onSeek }) {
  return (
    <div className="timeline" role="group" aria-label={t("lesson.timeline")}>
      {Array.from({ length: n }, (_, i) => (
        <button
          key={i}
          className={`tick ${i <= step ? "done" : ""} ${i === erreur ? "err" : ""} ${i === step ? "now" : ""}`}
          onClick={() => onSeek(i)}
          aria-label={`${t("lesson.move")} ${i + 1}`}
        />
      ))}
    </div>
  )
}

// ---------------- Mode « À toi » ----------------

function PracticeMode({ lesson, line, hero, next, onWatch }) {
  const n = line.steps.length
  const [played, setPlayed] = useState(0) // nombre de demi-coups déjà joués
  const [mistakes, setMistakes] = useState(0)
  const [tries, setTries] = useState(0) // erreurs sur le coup en cours
  const [feedback, setFeedback] = useState(null) // { kind, text }
  const [saved, setSaved] = useState(false)

  const done = played === n
  const expected = line.steps[played]
  const heroTurn = !done && (played % 2 === 0 ? "w" : "b") === hero
  const fen = played === 0 ? line.start : line.steps[played - 1].fen

  // L'ordi joue les coups de l'adversaire
  useEffect(() => {
    if (done || heroTurn) return
    const id = setTimeout(() => {
      const s = line.steps[played]
      playSound(s)
      setPlayed((p) => p + 1)
      setTries(0)
    }, played === 0 ? 600 : 750)
    return () => clearTimeout(id)
  }, [played, heroTurn, done, line])

  useEffect(() => {
    if (!done || saved) return
    setSaved(true)
    saveProgress(lesson.id, { vu: true, ...(mistakes === 0 ? { reussi: true } : {}) })
    if (mistakes === 0) recordAttempt(lesson.id, true)
  }, [done, saved, mistakes, lesson.id])

  function onMove({ from, to, promotion }) {
    if (!heroTurn) return false
    const ok = from === expected.from && to === expected.to && (!expected.promotion || promotion === expected.promotion)
    if (ok) {
      playSound(expected)
      setPlayed((p) => p + 1)
      setTries(0)
      setFeedback({ kind: "good", text: t("lesson.good") })
      return true
    }
    setMistakes((m) => m + 1)
    setTries((x) => x + 1)
    setFeedback({ kind: "bad", text: tries === 0 ? t("lesson.wrong1") : t("lesson.wrong2") })
    sounds.capture()
    return false
  }

  function restart() {
    setPlayed(0)
    setMistakes(0)
    setTries(0)
    setFeedback(null)
    setSaved(false)
  }

  // Indices : 1re erreur → on montre la pièce, 2e → la flèche du bon coup
  const highlights = {}
  const arrows = []
  if (heroTurn && tries >= 1) highlights[expected.from] = "good"
  if (heroTurn && tries >= 2) arrows.push({ from: expected.from, to: expected.to, color: GREEN })
  const last = played > 0 ? line.steps[played - 1] : null
  const explanation = (last ? lesson.explications[String(played - 1)] : lesson.idee) || t("lesson.practiceHint")

  return (
    <>
      <div className="board-wrap">
        <GameBoard
          fen={fen}
          orientation={hero === "w" ? "white" : "black"}
          lastMove={last ? { from: last.from, to: last.to } : null}
          movableColor={heroTurn ? hero : "none"}
          onMove={onMove}
          arrows={arrows}
          highlights={highlights}
        />
        {done && (
          <div className="board-overlay">
            <div className="panel lesson-end">
              <p className="panel-title big">{mistakes === 0 ? t("lesson.perfect") : t("lesson.doneWith", { n: mistakes })}</p>
              <p>{mistakes === 0 ? t("lesson.perfectText") : t("lesson.retryText")}</p>
              <div className="panel-actions">
                <button className="btn primary" onClick={restart}>↺ {t("lesson.retry")}</button>
                {next && (
                  <button className="btn" onClick={() => navigate(`/ecole/${next.id}`)}>{t("lesson.next")} →</button>
                )}
                <button className="btn ghost" onClick={onWatch}>▶ {t("lesson.watch")}</button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className={`caption ${feedback ? `fb-${feedback.kind}` : ""}`}>
        <div className="caption-move plain">
          {done ? t("lesson.finished") : heroTurn ? t("lesson.yourMove") : t("lesson.opponentMove")}
          {feedback && <span className={`feedback ${feedback.kind}`}>{feedback.text}</span>}
        </div>
        <p className="caption-text">{explanation || " "}</p>
      </div>

      <div className="practice-stats">
        <span>{t("lesson.progress", { a: Math.ceil(played / 2), b: Math.ceil(n / 2) })}</span>
        <span>{t("lesson.mistakes", { n: mistakes })}</span>
        <button className="btn small" onClick={restart}>↺ {t("lesson.retry")}</button>
      </div>
    </>
  )
}

// ---------------- petits morceaux ----------------

export { Level }

function playSound(s) {
  if (s.san.includes("#")) sounds.end()
  else if (s.san.includes("+")) sounds.check()
  else if (s.captured) sounds.capture()
  else sounds.move()
}

function readPref(key, fallback) {
  try {
    const v = localStorage.getItem(key)
    return v === null ? fallback : JSON.parse(v)
  } catch {
    return fallback
  }
}

function writePref(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // pas grave
  }
}
