import { useEffect, useRef, useState } from "react"
import { t } from "../i18n/index.js"

const MAX = 200

export default function Chat({ messages, me, players, onSend }) {
  const [text, setText] = useState("")
  const listRef = useRef(null)

  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages])

  function submit(e) {
    e.preventDefault()
    const clean = text.trim()
    if (!clean) return
    onSend(clean.slice(0, MAX))
    setText("")
  }

  // me = mon identifiant stable ("p1" / "p2" / "spectator")
  const who = (from) => {
    if (from === "spectator") return t("chat.spectator")
    if (from === me) return t("chat.you")
    if (me !== "spectator") return t("room.opponent")
    return from === players.w.id ? t("color.w") : t("color.b")
  }

  return (
    <section className="chat">
      <h2>{t("chat.title")}</h2>
      <div className="chat-list" ref={listRef}>
        {messages.length === 0 && <p className="muted">{t("chat.empty")}</p>}
        {messages.map((m) => (
          <p key={m.id} className={`chat-msg ${m.from === me ? "mine" : ""}`}>
            <strong>{who(m.from)}</strong> {m.text}
          </p>
        ))}
      </div>
      <form className="chat-form" onSubmit={submit}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={MAX}
          placeholder={t("chat.placeholder")}
          enterKeyHint="send"
        />
        <button className="btn" disabled={!text.trim()}>{t("chat.send")}</button>
      </form>
    </section>
  )
}
