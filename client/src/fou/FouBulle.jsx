import { useEffect, useRef, useState } from "react"
import FouImg, { humeurDe } from "./FouImg.jsx"

// La bulle du Fou : arrive dans le coin du haut, 1-2 phrases, repart au bout de 3 s.
// Elle reste au-dessus de l'échiquier (jamais dessus) et ne bloque aucun toucher.
export default function FouBulle() {
  const [msg, setMsg] = useState(null)
  const timer = useRef(null)
  useEffect(() => {
    const on = (e) => {
      clearTimeout(timer.current)
      setMsg({ texte: e.detail.texte, situation: e.detail.situation, k: Date.now() })
      timer.current = setTimeout(() => setMsg(null), 3000)
    }
    addEventListener("fou:dire", on)
    return () => { removeEventListener("fou:dire", on); clearTimeout(timer.current) }
  }, [])
  return (
    <div className="fou-bulle-zone" aria-live="polite">
      {msg && (
        <div className="fou-bulle" key={msg.k} onClick={() => setMsg(null)}>
          <FouImg humeur={humeurDe(msg.situation)} size={40} />
          <p><span className="sr-only">Le Fou : </span>{msg.texte}</p>
        </div>
      )}
    </div>
  )
}
