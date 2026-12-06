import { useState } from "react"
import { navigate } from "../router.jsx"
import CodeBoxes from "./CodeBoxes.jsx"

export default function JoinRoom() {
  const [code, setCode] = useState("")
  return (
    <main className="page tab-page">
      <h1 className="page-title">Rejoindre une salle</h1>
      <p className="page-sub">Tape le code que ton ami t'a donné.</p>
      <CodeBoxes value={code} onChange={setCode} onComplete={(c) => navigate(`/salle/${c}`)} autoFocus />
    </main>
  )
}
