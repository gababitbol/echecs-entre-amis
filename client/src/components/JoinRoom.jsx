import { useState } from "react"
import { navigate } from "../router.jsx"
import { t } from "../i18n/index.js"

export default function JoinRoom() {
  const [code, setCode] = useState("")
  const valid = /^\d{4}$/.test(code)

  return (
    <main className="page form-page">
      <h1>{t("join.title")}</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) navigate(`/salle/${code}`)
        }}
      >
        <input
          className="code-input"
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          maxLength={4}
          placeholder="0000"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
          aria-label={t("join.title")}
        />
        <button className="btn primary wide" disabled={!valid}>{t("join.submit")}</button>
      </form>
    </main>
  )
}
