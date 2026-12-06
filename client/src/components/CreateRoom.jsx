import { useEffect, useRef, useState } from "react"
import { socket, getPlayerToken, connectSocket } from "../net.js"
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

export default function CreateRoom() {
  const [color, setColor] = useState("random")
  const [timeId, setTimeId] = useState("5+0")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const timer = useRef(null)

  useEffect(() => {
    connectSocket()
    const onCreated = ({ code }) => {
      clearTimeout(timer.current)
      navigate(`/salle/${code}`, { replace: true })
    }
    const onError = ({ reason }) => {
      clearTimeout(timer.current)
      setBusy(false)
      setError(reason)
    }
    socket.on("room:created", onCreated)
    socket.on("room:error", onError)
    return () => {
      clearTimeout(timer.current)
      socket.off("room:created", onCreated)
      socket.off("room:error", onError)
    }
  }, [])

  function create() {
    setBusy(true)
    setError(null)
    const tc = TIMES.find((x) => x.id === timeId)
    socket.emit("room:create", { color, time: tc.time, increment: tc.increment, playerToken: getPlayerToken() })
    // Pas de réponse en 5 s → le serveur des salles ne tourne pas
    timer.current = setTimeout(() => {
      setBusy(false)
      setError(t("create.offline"))
    }, 5000)
  }

  return (
    <main className="page form-page">
      <h1>{t("create.title")}</h1>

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

      {error && <p className="error">{error}</p>}
      <button className="btn primary wide create-btn" onClick={create} disabled={busy}>
        {t("create.submit")}
      </button>
    </main>
  )
}
