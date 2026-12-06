import { useEffect, useState } from "react"

// Animation d'entrée : les pièces tombent sur l'échiquier, puis le logo apparaît.
// Une seule fois par visite, ~3 s, un tap la passe. Désactivée si « réduire les animations ».
const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR"
const GLYPH = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" }

const SQUARES = START.split("/").flatMap((row, r) =>
  row.replace(/\d/g, (n) => ".".repeat(+n)).split("").map((p, c) => ({ r, c, p: p === "." ? null : p }))
)

function seenThisVisit() {
  try { return sessionStorage.getItem("introSeen") === "1" } catch { return true }
}

export default function Intro() {
  const [show, setShow] = useState(() => !seenThisVisit())
  useEffect(() => {
    if (!show) return
    try { sessionStorage.setItem("introSeen", "1") } catch { /* rien */ }
    const t = setTimeout(() => setShow(false), 3000)
    return () => clearTimeout(t)
  }, [show])
  if (!show) return null
  return (
    <div className="intro" onClick={() => setShow(false)} aria-hidden="true">
      <div className="intro-board">
        {SQUARES.map(({ r, c, p }) => (
          <span key={`${r}${c}`} className={(r + c) % 2 ? "d" : ""}>
            {p && (
              <i className={p === p.toUpperCase() ? "w" : "b"} style={{ animationDelay: `${(r < 2 ? r : 7 - r) * 0.08 + c * 0.05}s` }}>
                {GLYPH[p.toLowerCase()]}
              </i>
            )}
          </span>
        ))}
      </div>
      <div className="intro-logo">
        <span className="glyph">♝</span>
        <strong>Fou du Roi</strong>
        <small>L'école d'échecs en 1 minute</small>
      </div>
    </div>
  )
}
