import { useState } from "react"
import { createRoom } from "../net.js"
import { navigate } from "../router.jsx"
import { t } from "../i18n/index.js"

const COLORS = [
  { value: "w", label: "create.color.w" },
  { value: "random", label: "create.color.random" },
  { value: "b", label: "create.color.b" },
]

const TIMES = [
  { id: "3+2", time: 3, increment: 2 },
  { id: "5+0", time: 5, increment: 0 },
  { id: "10+0", time: 10, increment: 0 },
  { id: "none", time: null, increment: null },
]

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* plein */ } }

// Les options d'une salle, déjà remplies (les derniers choix, sinon 5 min, couleur au hasard) :
// on peut créer tout de suite sans rien toucher. Utilisé dans la fenêtre du bas de la page Jouer et sur /creer.
export function RoomOptions() {
  const last = read("salleChoix", {})
  const [color, setColor] = useState(last.color ?? "random")
  const [timeId, setTimeId] = useState(last.timeId ?? "5+0")
  const [busy, setBusy] = useState(false)
  const [slow, setSlow] = useState(false)
  const [error, setError] = useState(null)
  // options qui demandent l'accord des deux joueurs (ton ami confirme en arrivant)
  const [fou, setFou] = useState(last.fou ?? false)
  const [jokers, setJokers] = useState(last.jokers ?? false)

  async function create() {
    setBusy(true)
    setError(null)
    write("salleChoix", { color, timeId, fou, jokers })
    const tc = TIMES.find((x) => x.id === timeId)
    try {
      const room = await createRoom({ color, time: tc.time, increment: tc.increment, fou, jokers }, () => setSlow(true))
      navigate(`/partie/${room.key}`, { replace: true })
    } catch (e) {
      setBusy(false)
      setSlow(false)
      setError(e.message)
    }
  }

  return (
    <div className="room-options">
      <p className="label">{t("create.time")}</p>
      <div className="segmented four">
        {TIMES.map((x) => (
          <button key={x.id} className={timeId === x.id ? "active" : ""} onClick={() => setTimeId(x.id)}>
            {x.id === "none" ? t("create.time.none") : x.id}
          </button>
        ))}
      </div>

      <p className="label spaced">{t("create.color")}</p>
      <div className="segmented">
        {COLORS.map((c) => (
          <button key={c.value} className={color === c.value ? "active" : ""} onClick={() => setColor(c.value)}>
            {t(c.label)}
          </button>
        ))}
      </div>

      <p className="label spaced">Options (ton ami doit aussi les cocher)</p>
      <div className="salle-options">
        <label className="salle-option">
          <input type="checkbox" checked={fou} onChange={(e) => setFou(e.target.checked)} />
          <span className="salle-option-txt"><b>🃏 Fou commentateur</b><small>Le Fou commente le match pour vous deux.</small></span>
        </label>
        <label className="salle-option">
          <input type="checkbox" checked={jokers} onChange={(e) => setJokers(e.target.checked)} />
          <span className="salle-option-txt"><b>✨ Partie avec jokers</b><small>Chacun peut utiliser ses jokers du jour.</small></span>
        </label>
      </div>

      {error && <p className="error">{error}</p>}
      <button className="btn primary wide big-go create-btn" onClick={create} disabled={busy}>
        {busy ? (slow ? "Le serveur se réveille…" : "Création…") : "Créer la salle"}
      </button>
    </div>
  )
}

export default function CreateRoom() {
  return (
    <main className="page tab-page">
      <button className="back-btn" onClick={() => navigate("/jouer")}>← Jouer</button>
      <h1 className="page-title">Jouer avec un ami</h1>
      <RoomOptions />
    </main>
  )
}
