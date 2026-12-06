import { useEffect, useRef } from "react"
import { t } from "../i18n/index.js"
import { toFrench } from "../notation.js"

export default function MoveList({ history }) {
  const endRef = useRef(null)
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" })
  }, [history.length])

  const rows = []
  for (let i = 0; i < history.length; i += 2) {
    rows.push({ n: i / 2 + 1, w: history[i], b: history[i + 1] })
  }

  return (
    <section className="moves">
      <h2>{t("moves.title")}</h2>
      {rows.length === 0 ? (
        <p className="muted">{t("moves.empty")}</p>
      ) : (
        <ol className="move-grid">
          {rows.map((r, i) => (
            <li key={r.n} className={i === rows.length - 1 ? "current" : ""}>
              <span className="num">{r.n}.</span>
              <span>{toFrench(r.w)}</span>
              <span>{r.b ? toFrench(r.b) : ""}</span>
            </li>
          ))}
          <div ref={endRef} />
        </ol>
      )}
    </section>
  )
}
