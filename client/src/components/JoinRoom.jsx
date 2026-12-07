// « Rejoindre une salle » : un vrai écran. Le Fou attend, un grand champ pour le code à 4 chiffres.
import { useRef, useState } from "react"
import { navigate } from "../router.jsx"
import { findRoom } from "../net.js"
import CodeBoxes from "../ui/CodeInput.jsx"
import FouImg from "../fou/FouImg.jsx"

export default function JoinRoom() {
  const [code, setCode] = useState("")
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const input = useRef(null)
  async function join(c) {
    setBusy(true)
    setError(null)
    try {
      navigate(`/partie/${await findRoom(c)}`)
    } catch (e) {
      setError(e.message)
      setBusy(false)
      setCode("")
      input.current?.focus()
    }
  }
  return (
    <main className="page tab-page join-page">
      <button className="back-btn" onClick={() => navigate("/jouer")}>← Jouer</button>
      <div className="join-fou">
        <FouImg humeur={error ? "decu" : busy ? "concentre" : "encourageant"} size={150} />
        <p className="play-bulle">{busy ? "Je cherche ta salle…" : error ? "Hmm, ce code ne marche pas. Réessaie !" : "Je t'attends ! Tape le code et on y va."}</p>
      </div>
      <h1 className="page-title center">Ton ami t'a envoyé un code à 4 chiffres ?</h1>
      <p className="page-sub center">Tape-le ici : la partie commence tout de suite.</p>
      <div className="join-code">
        <CodeBoxes ref={input} value={code} onChange={(v) => { setCode(v); setError(null) }} onComplete={join} autoFocus />
      </div>
      {error && <p className="error center" role="alert">{error}</p>}
      <p className="join-astuce">Pas de code ? <button className="link-btn" onClick={() => navigate("/jouer")}>Crée ta salle</button> et envoie-le à ton ami.</p>
    </main>
  )
}
