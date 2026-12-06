import { useRef, useState } from "react"
import { navigate } from "../router.jsx"
import { findRoom } from "../net.js"
import CodeBoxes from "../ui/CodeInput.jsx"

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
    <main className="page tab-page">
      <button className="back-btn" onClick={() => navigate("/jouer")}>← Jouer</button>
      <h1 className="page-title">Rejoindre une salle</h1>
      <p className="page-sub">{busy ? "Recherche de la salle…" : "Tape le code que ton ami t'a donné."}</p>
      <CodeBoxes ref={input} value={code} onChange={(v) => { setCode(v); setError(null) }} onComplete={join} autoFocus />
      {error && <p className="error">{error}</p>}
    </main>
  )
}
