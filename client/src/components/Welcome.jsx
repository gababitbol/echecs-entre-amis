import { useRef, useState } from "react"
import Icon from "./Icons.jsx"

// Présentation en 3 écrans (Regarde, Joue, Gagne ta ceinture).
// Plus montrée à l'arrivée : la 1re vidéo démarre tout de suite, avec une bulle
// « Glisse vers le haut » (audit U1). On la revoit seulement depuis Moi → Réglages.
const KEY = "welcomed"
const AGAIN = "welcomeAgain"

export function shouldWelcome() {
  try { return sessionStorage.getItem(AGAIN) === "1" } catch { return false }
}

const MINI = ["r", "", "", "q", "k", "", "", "r", "p", "p", "", "", "", "p", "p", "p", "", "", "n", "", "", "", "", "", "", "", "b", "", "p", "", "", "Q"]
const GLYPH = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟", Q: "♛" }

const SLIDES = [
  {
    title: "Regarde",
    text: "Une leçon d'échecs en 1 minute. Glisse vers le haut pour la suivante.",
    art: (
      <span className="w-phone">
        <span className="w-play"><Icon name="play" size={40} /></span>
        <span className="w-swipe"><Icon name="up" size={28} /></span>
      </span>
    ),
  },
  {
    title: "Joue",
    text: "La vidéo s'arrête au bon moment : à toi de trouver le coup gagnant.",
    art: (
      <span className="w-board">
        {MINI.map((p, i) => (
          <span key={i} className={`${(Math.floor(i / 8) + i) % 2 ? "d" : ""} ${i === 31 ? "hl" : ""}`}>
            {p && <i className={p === "Q" ? "w" : ""}>{GLYPH[p]}</i>}
          </span>
        ))}
      </span>
    ),
  },
  {
    title: "Gagne ta ceinture",
    text: "Chaque piège trouvé devient une carte dans ton carnet. Blanche, jaune, orange… jusqu'à la noire.",
    art: (
      <span className="w-belts">
        {[1, 2, 3, 4, 5, 6, 7].map((n, i) => (
          <span key={n} style={{ background: `var(--belt-${n})`, animationDelay: `${i * 0.08}s` }} />
        ))}
      </span>
    ),
  },
]

export default function Welcome({ onDone }) {
  const [i, setI] = useState(0)
  const track = useRef(null)

  function finish() {
    try { localStorage.setItem(KEY, "1"); sessionStorage.removeItem(AGAIN) } catch { /* rien */ }
    // Le tap compte comme geste : le fil peut activer le son tout de suite.
    window.dispatchEvent(new Event("feed:unlock"))
    onDone()
  }

  const go = (n) => setI(Math.max(0, Math.min(SLIDES.length - 1, n)))

  // Glisser du doigt à gauche / à droite
  const start = useRef(null)
  const [drag, setDrag] = useState(0)
  function down(e) { start.current = e.clientX; track.current?.setPointerCapture?.(e.pointerId) }
  function move(e) { if (start.current !== null) setDrag(e.clientX - start.current) }
  function up() {
    if (start.current === null) return
    const w = track.current?.clientWidth || 1
    if (drag < -w * 0.18) go(i + 1)
    else if (drag > w * 0.18) go(i - 1)
    start.current = null
    setDrag(0)
  }

  const last = i === SLIDES.length - 1
  return (
    <div className="welcome" role="dialog" aria-label="Bienvenue sur Fou du Roi">
      <button className="welcome-skip" onClick={finish}>Passer</button>
      <div className="welcome-track" ref={track} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <div className="welcome-rail" style={{ transform: `translateX(calc(${-i * 100}% + ${drag}px))`, transition: drag ? "none" : undefined }}>
        {SLIDES.map((s, n) => (
          <section key={s.title} className={`welcome-slide ${n === i ? "on" : ""}`}>
            <div className="welcome-art" aria-hidden="true">{s.art}</div>
            <small className="welcome-step">{n + 1} / 3</small>
            <h2>{s.title}</h2>
            <p>{s.text}</p>
          </section>
        ))}
        </div>
      </div>
      <div className="welcome-foot">
        <span className="welcome-dots" aria-hidden="true">
          {SLIDES.map((_, n) => <span key={n} className={n === i ? "on" : ""} />)}
        </span>
        <button className="cta-friend welcome-next" onClick={() => (last ? finish() : go(i + 1))}>
          {last ? "C'est parti !" : "Suivant"}
        </button>
      </div>
    </div>
  )
}
