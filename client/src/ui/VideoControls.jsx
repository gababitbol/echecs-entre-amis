import { useEffect, useRef, useState } from "react"
import Icon from "../components/Icons.jsx"

// Lecteur 100 % maison (design A « plein écran pur ») posé sur une <video> sans contrôles natifs.
// - 1 tap : pause / reprise, grande icône qui s'efface toute seule
// - double tap à gauche / à droite : −5 s / +5 s
// - barre fine qui grossit au toucher, glissable, temps affiché pendant le glissement
// - points dorés aux moments « À toi de jouer » : les toucher saute à ce moment
// - en haut à droite : son (mémorisé) et vitesse (0,75× · 1× · 1,25× · 1,5×, affichée)

export const SPEEDS = [1, 1.25, 1.5, 0.75]
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* rien */ } }

// Son : un seul réglage pour tout le site (fil et leçons).
export const getSoundOn = () => read("soundOn", false)
export function setSoundOn(on) {
  write("soundOn", on)
  window.dispatchEvent(new Event("sound:change"))
}
export function useSoundOn() {
  const [on, setOn] = useState(getSoundOn)
  useEffect(() => {
    const f = () => setOn(getSoundOn())
    window.addEventListener("sound:change", f)
    return () => window.removeEventListener("sound:change", f)
  }, [])
  return on
}

// Reprendre où on s'était arrêté : position gardée par vidéo.
export function savedPosition(key) { return read("videoPos", {})[key] ?? 0 }
export function savePosition(key, t, duration) {
  const all = read("videoPos", {})
  if (!duration || t < 2 || t > duration - 3) delete all[key]
  else all[key] = +t.toFixed(1)
  write("videoPos", all)
}

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`
export const speedLabel = (s) => `${String(s).replace(".", ",")}×`

export default function VideoControls({ videoRef, markers = [], onMarker, hidden, started }) {
  const sound = useSoundOn()
  const [speed, setSpeed] = useState(() => read("videoSpeed", 1))
  const [time, setTime] = useState(0)
  const [dur, setDur] = useState(0)
  const [flash, setFlash] = useState(null) // { kind: "play" | "pause", n }
  const [skip, setSkip] = useState(null) // { side: "left" | "right", n }
  const [drag, setDrag] = useState(null) // ratio pendant le glissement
  const taps = useRef({ t: 0, timer: null })
  const bar = useRef(null)

  // Suit la vidéo (temps, durée) et applique son + vitesse.
  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    const sync = () => { setTime(v.currentTime); if (v.duration) setDur(v.duration) }
    const apply = () => { v.playbackRate = speed; v.muted = !sound; sync() }
    apply()
    v.addEventListener("timeupdate", sync)
    v.addEventListener("loadedmetadata", apply)
    v.addEventListener("durationchange", sync)
    return () => {
      v.removeEventListener("timeupdate", sync)
      v.removeEventListener("loadedmetadata", apply)
      v.removeEventListener("durationchange", sync)
    }
  }, [videoRef, speed, sound])
  useEffect(() => () => clearTimeout(taps.current.timer), [])

  function toggle() {
    const v = videoRef.current
    if (!v) return
    // 1er lancement d'une leçon, son jamais réglé : on le met (le tap est un geste, le téléphone accepte)
    if (!started && localStorage.getItem("soundOn") === null) { v.muted = false; setSoundOn(true) }
    if (v.paused) { v.play().catch(() => {}); setFlash({ kind: "play", n: Date.now() }) }
    else { v.pause(); setFlash({ kind: "pause", n: Date.now() }) }
  }

  function jump(side) {
    const v = videoRef.current
    if (!v) return
    v.currentTime = Math.max(0, Math.min((v.duration || 0) - 0.1, v.currentTime + (side === "left" ? -5 : 5)))
    setSkip({ side, n: Date.now() })
  }

  // Un tap attend 250 ms : si un 2e tap arrive sur un côté, c'est un saut de 5 s.
  function onTap(e) {
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const side = x < 0.33 ? "left" : x > 0.67 ? "right" : null
    const now = Date.now()
    if (side && now - taps.current.t < 250 && started) {
      clearTimeout(taps.current.timer)
      taps.current.t = 0
      jump(side)
      return
    }
    taps.current.t = now
    clearTimeout(taps.current.timer)
    taps.current.timer = setTimeout(toggle, side && started ? 250 : 0)
  }

  // Barre : glisser avec le doigt (pointer capture), relâcher = aller à ce moment.
  const ratioAt = (e) => {
    const r = bar.current.getBoundingClientRect()
    return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
  }
  function onBarDown(e) {
    e.stopPropagation()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDrag(ratioAt(e))
  }
  function onBarMove(e) { if (drag !== null) setDrag(ratioAt(e)) }
  function onBarUp(e) {
    if (drag === null) return
    const v = videoRef.current
    if (v && v.duration) v.currentTime = ratioAt(e) * v.duration
    setDrag(null)
  }

  function cycleSpeed() {
    const s = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]
    setSpeed(s)
    write("videoSpeed", s)
  }

  if (hidden) return null
  const ratio = drag ?? (dur ? time / dur : 0)

  return (
    <div className="vc">
      <button className="vc-tap" onClick={onTap} aria-label={started ? "Pause ou lecture (double tap sur un côté : 5 secondes)" : "Lire la vidéo"}>
        {!started && <span className="vc-big" aria-hidden="true"><Icon name="play" size={44} /></span>}
        {flash && started && <span key={flash.n} className="vc-big vc-flash" aria-hidden="true"><Icon name={flash.kind === "pause" ? "pause" : "play"} size={44} /></span>}
        {skip && <span key={skip.n} className={`vc-skip ${skip.side}`} aria-hidden="true">{skip.side === "left" ? "−5 s" : "+5 s"}</span>}
      </button>

      <div className="vc-top">
        <button className="vc-btn" onClick={() => setSoundOn(!sound)} aria-pressed={sound} aria-label={sound ? "Couper le son" : "Remettre le son"}>
          <Icon name={sound ? "sound" : "muted"} size={20} />
        </button>
        <button className="vc-btn vc-speed" onClick={cycleSpeed} aria-label={`Vitesse ${speedLabel(speed)}, changer`}>{speedLabel(speed)}</button>
      </div>

      <div className="vc-bottom">
        <div
          ref={bar}
          className={`vc-bar ${drag !== null ? "drag" : ""}`}
          role="slider"
          tabIndex={0}
          aria-label="Position dans la vidéo"
          aria-valuemin={0}
          aria-valuemax={Math.round(dur)}
          aria-valuenow={Math.round(time)}
          aria-valuetext={`${fmt(time)} sur ${fmt(dur)}`}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") jump("left")
            if (e.key === "ArrowRight") jump("right")
          }}
          onPointerDown={onBarDown}
          onPointerMove={onBarMove}
          onPointerUp={onBarUp}
          onPointerCancel={() => setDrag(null)}
        >
          <span className="vc-track"><span className="vc-fill" style={{ transform: `scaleX(${ratio})` }} /></span>
          {drag !== null && <span className="vc-time" style={{ left: `${drag * 100}%` }}>{fmt(drag * dur)} / {fmt(dur)}</span>}
        </div>
        {/* repères à côté de la barre (pas dedans : un curseur ne doit pas contenir de boutons) */}
        {dur > 0 && markers.map((m) => (
          <button
            key={m}
            className="vc-mark"
            style={{ left: `${(m / dur) * 100}%` }}
            aria-label={`Aller au moment « À toi de jouer » (${fmt(m)})`}
            onClick={(e) => { e.stopPropagation(); onMarker?.(m) }}
          />
        ))}
      </div>
    </div>
  )
}
