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

// « Changer les réglages » : temps et couleur, puis création de la salle.
export default function CreateRoom() {
  const [color, setColor] = useState("random")
  const [timeId, setTimeId] = useState("5+0")
  const [busy, setBusy] = useState(false)
  const [slow, setSlow] = useState(false)
  const [error, setError] = useState(null)
  // options qui demandent l'accord des deux joueurs (ton ami confirme en arrivant)
  const [fou, setFou] = useState(false)
  const [jokers, setJokers] = useState(false)

  async function create() {
    setBusy(true)
    setError(null)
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
    <main className="page tab-page">
      <button className="back-btn" onClick={() => navigate("/jouer")}>← Jouer</button>
      <h1 className="page-title">Réglages de la partie</h1>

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
      <button className="btn primary wide create-btn" onClick={create} disabled={busy}>
        {busy ? (slow ? "Le serveur se réveille…" : "Création…") : t("create.submit")}
      </button>
    </main>
  )
}
