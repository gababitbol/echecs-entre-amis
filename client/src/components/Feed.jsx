import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react"
import { Link, navigate } from "../router.jsx"
import { lessons } from "../lessons/index.js"
import { getProgress, saveProgress } from "../progress.js"
import videos from "../videos.json"
import posters from "../posters.json"
import { useSoundOn, setSoundOn } from "../ui/VideoControls.jsx"
import { videoUrl, videoFailed, passerEn720 } from "../media.js"
import Icon from "./Icons.jsx"
import Paywall from "../ui/Paywall.jsx"
import { canWatch, countView } from "../club.js"

// L'échiquier (chess.js + react-chessboard) n'est chargé qu'au moment de « À toi de jouer ».
const QuizBoard = lazy(() => import("./QuizBoard.jsx"))

// Durée avant la leçon suivante : la barre .next-count lit la même valeur (--dur-autonext).
const AUTO_NEXT_MS = 6000

// Le fil vidéo, comme TikTok : une leçon par écran, swipe vers le haut pour la suivante.
// Trois lecteurs vidéo seulement, recyclés (précédente / actuelle / suivante) :
// la suivante est déjà chargée quand on swipe, et une fois le son activé par un tap,
// il reste activé (le téléphone accepte le son sur ces 3 lecteurs « débloqués »).
const CATEGORY = { "mat-rapide": "Mat rapide", piege: "Piège", "partie-celebre": "Partie célèbre" }

function readLikes() {
  try { return new Set(JSON.parse(localStorage.getItem("likes")) ?? []) } catch { return new Set() }
}

export default function Feed() {
  // Les leçons pas encore vues d'abord : on tombe toujours sur du nouveau.
  const list = useMemo(() => {
    const p = getProgress()
    const all = lessons.filter((l) => videos[l.id])
    return [...all.filter((l) => !p[l.id]?.vu), ...all.filter((l) => p[l.id]?.vu)]
  }, [])

  const scroller = useRef(null)
  const vids = [useRef(null), useRef(null), useRef(null)]
  const [active, setActive] = useState(0)
  const [ready, setReady] = useState({}) // slot -> index affiché et prêt
  const [paused, setPaused] = useState(false)
  // Son mémorisé pour tout le site ; « blocked » = le téléphone a refusé le son sans tap (on ne l'enregistre pas)
  const soundPref = useSoundOn()
  const [blocked, setBlocked] = useState(false)
  const soundOn = soundPref && !blocked
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { vids.forEach((r) => { if (r.current) r.current.muted = !soundOn }) }, [soundOn])
  const [progress, setProgress] = useState(0)
  const [asking, setAsking] = useState(null) // [demi-coup, réflexion, coup]
  const [ended, setEnded] = useState(false)
  const [swiped, setSwiped] = useState(() => { try { return localStorage.getItem("swiped") === "1" } catch { return true } })
  const [likes, setLikes] = useState(readLikes)
  const [burst, setBurst] = useState(0)
  const [locked, setLocked] = useState(false)
  const [clubTick, setClubTick] = useState(0)
  const [warm, setWarm] = useState(false) // la vidéo en cours joue bien : on peut charger la suivante
  // Dès que la vidéo joue bien, on prépare l'échiquier de « À toi de jouer » en arrière-plan.
  useEffect(() => { if (warm) import("./QuizBoard.jsx") }, [warm])
  const [, setRetry] = useState(0)
  const [broken, setBroken] = useState(() => new Set()) // vidéos qui ne chargent pas du tout
  useEffect(() => {
    const on = () => setClubTick((n) => n + 1)
    window.addEventListener("club:change", on)
    return () => window.removeEventListener("club:change", on)
  }, [])
  const answered = useRef(new Set())
  const tapTimer = useRef(null)
  const lastTap = useRef(0)
  const nextTimer = useRef(null)
  const resumeTimer = useRef(null)
  useEffect(() => () => { clearTimeout(nextTimer.current); clearTimeout(resumeTimer.current); clearTimeout(tapTimer.current) }, [])

  const lesson = list[active]
  const marks = lesson && videos[lesson.id]
  const slotOf = (i) => ((i % 3) + 3) % 3
  const current = () => vids[slotOf(active)].current

  // Quelle leçon chaque lecteur affiche : précédente, actuelle, suivante.
  const slots = [0, 1, 2].map((s) => [active - 1, active, active + 1].find((i) => slotOf(i) === s))

  // Changement de vidéo : on lance la nouvelle, on remet les autres au début.
  useEffect(() => {
    clearTimeout(resumeTimer.current)
    setAsking(null)
    setEnded(false)
    setPaused(false)
    setProgress(0)
    answered.current = new Set()
    clearTimeout(nextTimer.current)
    // Après les vidéos gratuites du jour : la vidéo reste en pause, floutée, avec la carte Club.
    const free = canWatch(list[active].id)
    setLocked(!free)
    if (free) countView(list[active].id)
    vids.forEach((r, s) => {
      const v = r.current
      if (!v) return
      if (s === slotOf(active) && free) {
        v.currentTime = 0
        v.muted = !soundOn
        v.play().catch(() => {
          // le téléphone refuse le son sans tap : on relance en muet
          v.muted = true
          setBlocked(true)
          v.play().catch(() => setPaused(true))
        })
      } else {
        v.pause()
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, clubTick])

  function onScroll() {
    const el = scroller.current
    const i = Math.round(el.scrollTop / el.clientHeight)
    if (i !== active && i >= 0 && i < list.length) {
      setActive(i)
      setWarm(false)
      if (!swiped) { setSwiped(true); try { localStorage.setItem("swiped", "1") } catch { /* rien */ } }
    }
  }

  function goTo(i) {
    const el = scroller.current
    if (!el || i < 0 || i >= list.length) return
    el.scrollTo({ top: i * el.clientHeight, behavior: "smooth" })
  }

  // Clavier sur ordinateur : flèches pour changer, espace pour pause.
  useEffect(() => {
    function onKey(e) {
      if (asking || e.target.closest?.("input, textarea")) return
      if (e.key === "ArrowDown") { e.preventDefault(); goTo(active + 1) }
      else if (e.key === "ArrowUp") { e.preventDefault(); goTo(active - 1) }
      else if (e.key === " ") { e.preventDefault(); togglePlay() }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  // Premier tap : active le son sur les 3 lecteurs (dans le geste, sinon le téléphone refuse).
  function unlockSound() {
    vids.forEach((r, s) => {
      const v = r.current
      if (!v) return
      v.muted = false
      if (s !== slotOf(active)) v.play().then(() => v.pause()).catch(() => {})
    })
    setBlocked(false)
    setSoundOn(true)
  }

  useEffect(() => {
    const onUnlock = () => unlockSound()
    window.addEventListener("feed:unlock", onUnlock)
    return () => window.removeEventListener("feed:unlock", onUnlock)
  })

  function togglePlay() {
    const v = current()
    if (!v || asking || locked) return
    if (ended) { v.currentTime = 0; setEnded(false) }
    if (v.paused) { v.play().catch(() => {}); setPaused(false) } else { v.pause(); setPaused(true) }
  }

  function like(on = true) {
    const next = new Set(likes)
    if (on) next.add(lesson.id); else next.delete(lesson.id)
    setLikes(next)
    try { localStorage.setItem("likes", JSON.stringify([...next])) } catch { /* rien */ }
  }

  // Tap = pause/lecture, double tap = j'aime (avec un gros cœur).
  function onTap() {
    if (!soundOn) { unlockSound(); return }
    const now = Date.now()
    if (now - lastTap.current < 280) {
      clearTimeout(tapTimer.current)
      lastTap.current = 0
      like(true)
      setBurst((b) => b + 1)
      return
    }
    lastTap.current = now
    tapTimer.current = setTimeout(togglePlay, 280)
  }

  function onTime(slot) {
    const v = vids[slot].current
    if (!v || slot !== slotOf(active)) return
    if (!warm && v.currentTime > 2) setWarm(true)
    setProgress(v.duration ? v.currentTime / v.duration : 0)
    if (asking || !marks) return
    for (const q of marks.q ?? []) {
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
    const v = current()
    const q = asking
    setAsking(null)
    if (!v || !q) return
    answered.current.add(q[0])
    v.currentTime = q[2]
    v.play().catch(() => {})
    setPaused(false)
  }

  function onEnded(slot) {
    if (slot !== slotOf(active)) return
    saveProgress(lesson.id, { vu: true })
    setEnded(true)
    if (active < list.length - 1) nextTimer.current = setTimeout(() => goTo(active + 1), AUTO_NEXT_MS)
  }

  function seek(e) {
    const v = current()
    if (!v || !v.duration || asking) return
    const r = e.currentTarget.getBoundingClientRect()
    v.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * v.duration
    setEnded(false)
  }

  async function share() {
    const url = `${location.origin}/ecole/${lesson.id}`
    try {
      if (navigator.share) await navigator.share({ title: lesson.nom, text: `${lesson.nom} : ${lesson.accroche}`, url })
      else await navigator.clipboard.writeText(url)
    } catch { /* partage annulé */ }
  }

  if (!list.length) return null

  return (
    <div className="feed" ref={scroller} onScroll={onScroll}>
      {/* Les 3 lecteurs, posés à la hauteur de la leçon qu'ils affichent */}
      {slots.map((i, s) => {
        const l = list[i]
        return (
          <video
            key={s}
            ref={vids[s]}
            className={`feed-video ${l && ready[s] === i ? "on" : ""} ${s === slotOf(active) && asking ? "dim" : ""} ${s === slotOf(active) && locked ? "locked" : ""}`}
            style={{ top: `${(i ?? 0) * 100}%` }}
            src={l ? videoUrl(l.id) : undefined}
            poster={l ? posters[l.id] : undefined}
            muted={!soundOn}
            playsInline
            // la vidéo en cours se charge tout de suite ; les voisines attendent
            // qu'elle joue depuis 2 s (sinon elles lui volent la connexion)
            preload={s === slotOf(active) || warm ? "auto" : "metadata"}
            onError={() => { if (!l) return; if (videoFailed(l.id)) setRetry((n) => n + 1); else setBroken((b) => new Set(b).add(l.id)) }}
            onCanPlay={() => l && broken.has(l.id) && setBroken((b) => { const n = new Set(b); n.delete(l.id); return n })}
            controlsList="nodownload noplaybackrate"
            disablePictureInPicture
            disableRemotePlayback
            onContextMenu={(e) => e.preventDefault()}
            onLoadedData={() => l && setReady((r) => ({ ...r, [s]: i }))}
            // connexion lente (la vidéo cale plus de 2,5 s) : les vidéos suivantes passent en 720p
            onWaiting={(e) => { const v = e.currentTarget; clearTimeout(v._cale); v._cale = setTimeout(() => { if (v.readyState < 3) passerEn720() }, 2500) }}
            onPlaying={(e) => clearTimeout(e.currentTarget._cale)}
            onTimeUpdate={() => onTime(s)}
            onEnded={() => onEnded(s)}
          />
        )
      })}

      {list.map((l, i) => (
        <section key={l.id} className="feed-slide" aria-label={l.nom}>
          {Math.abs(i - active) <= 2 && posters[l.id] && <img className={`feed-poster ${i === active && locked ? "locked" : ""}`} src={posters[l.id]} alt="" fetchPriority={i === active ? "high" : "low"} decoding="async" />}
          {i === active && locked && <div className="feed-lock"><Paywall onLater={() => (i > 0 ? goTo(i - 1) : navigate("/jouer"))} /></div>}
          {i === active && !locked && (
            <>
              <button className="feed-tap" onClick={onTap} aria-label={paused ? "Lecture" : "Pause"} />

              {!soundOn && !asking && (
                // comme Instagram : un petit haut-parleur barré, qui pulse une fois ; un tap n'importe où active le son
                <button className="feed-sound" onClick={unlockSound} aria-label="Activer le son">
                  <Icon name="muted" size={20} />
                </button>
              )}

              {broken.has(l.id) && (
                <div className="feed-error" role="alert">
                  <strong>La vidéo ne charge pas.</strong>
                  <span>Vérifie ta connexion, puis réessaie.</span>
                  <button className="btn primary" onClick={() => {
                    setBroken((b) => { const n = new Set(b); n.delete(l.id); return n })
                    document.querySelectorAll(".feed-video").forEach((v) => v.load())
                  }}>Réessayer</button>
                </div>
              )}

              {paused && !asking && !ended && <span className="feed-paused" aria-hidden="true"><Icon name="play" size={44} /></span>}
              {burst > 0 && <span key={burst} className="feed-heart" aria-hidden="true"><Icon name="heartFill" size={110} /></span>}

              <div className="feed-rail">
                <button className={`rail-btn ${likes.has(l.id) ? "liked" : ""}`} onClick={() => like(!likes.has(l.id))} aria-pressed={likes.has(l.id)}>
                  <Icon name={likes.has(l.id) ? "heartFill" : "heart"} size={26} /><small className="sr-only">J'aime</small>
                </button>
                <Link to="/carnet" className="rail-btn">
                  <Icon name="cards" size={26} /><small className="sr-only">Mes jokers</small>
                </Link>
                <button className="rail-btn" onClick={share}>
                  <Icon name="share" size={26} /><small className="sr-only">Partager</small>
                </button>
                <button className="rail-btn" onClick={() => navigate(`/ecole/${l.id}`)}>
                  <Icon name="jouer" size={26} /><small className="sr-only">Jouer la position</small>
                </button>
                {soundOn && (
                  <button className="rail-btn" onClick={() => setSoundOn(false)}>
                    <Icon name="sound" size={26} /><small className="sr-only">Couper le son</small>
                  </button>
                )}
              </div>

              {/* Le titre est déjà dans la vidéo : ici, seulement pour les lecteurs d'écran */}
              <div className="feed-info sr-only">
                <small className="feed-cat">{CATEGORY[l.categorie] ?? "Leçon"} · tu joues les {l.couleur}</small>
                <strong>{l.nom}</strong>
                <span>{l.accroche}</span>
              </div>

              <div className="feed-bar" onClick={seek} role="presentation">
                <span style={{ transform: `scaleX(${progress})` }} />
              </div>

              {i === 0 && !swiped && !asking && (
                <button className="feed-swipe-hint" onClick={() => goTo(1)}>
                  <Icon name="up" size={22} /> Glisse vers le haut
                </button>
              )}

              {asking && (
                <div className="feed-quiz" role="dialog" aria-label="À toi de jouer">
                  <Suspense fallback={<div className="quiz-skeleton" aria-busy="true" aria-label="Chargement de l'échiquier" />}>
                  <QuizBoard
                    key={`${l.id}-${asking[0]}`}
                    lesson={l}
                    ply={asking[0]}
                    title="À toi de jouer !"
                    onDone={() => { resumeTimer.current = setTimeout(continueVideo, 2200) }}
                    actions={(r) => r && <button className="btn primary small" onClick={continueVideo}>Voir la suite</button>}
                  />
                  </Suspense>
                </div>
              )}

              {ended && (
                <div className="feed-end">
                  <strong>Bien joué !</strong>
                  <button className="btn primary" onClick={() => navigate(`/ecole/${l.id}`)}>Rejoue-le toi-même</button>
                  {i < list.length - 1 && (
                    <button className="btn ghost" onClick={() => goTo(i + 1)}>
                      Leçon suivante <span className="next-count" style={{ "--dur-autonext": `${AUTO_NEXT_MS}ms` }} />
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      ))}
    </div>
  )
}
