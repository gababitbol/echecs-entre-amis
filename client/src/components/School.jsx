import { useState } from "react"
import { Link } from "../router.jsx"
import { lessons } from "../lessons/index.js"
import { getProgress } from "../progress.js"
import LessonTile from "./LessonTile.jsx"
import { t } from "../i18n/index.js"

const FILTERS = [
  { id: "all", test: () => true },
  { id: "mat-rapide", test: (l) => l.categorie === "mat-rapide" },
  { id: "piege", test: (l) => l.categorie === "piege" },
  { id: "partie-celebre", test: (l) => l.categorie === "partie-celebre" },
  { id: "blancs", test: (l) => l.couleur === "blancs" },
  { id: "noirs", test: (l) => l.couleur === "noirs" },
]

// Liste des leçons « coups de maître »
export default function School() {
  const [filter, setFilter] = useState("all")
  const progress = getProgress()
  const shown = lessons.filter(FILTERS.find((f) => f.id === filter).test)
  const seen = lessons.filter((l) => progress[l.id]?.vu).length
  const mastered = lessons.filter((l) => progress[l.id]?.reussi).length

  return (
    <main className="page school wide">
      <h1>{t("school.title")}</h1>
      <p className="home-tagline">{t("school.tagline")}</p>

      <div className="school-progress">
        <div className="bar"><span style={{ width: `${(mastered / lessons.length) * 100}%` }} /></div>
        <small>{t("school.stats", { seen, mastered, total: lessons.length })}</small>
      </div>
      <Link to="/carnet" className="book-link">🃏 {t("school.bookLink")}</Link>

      <div className="chips">
        {FILTERS.map((f) => (
          <button key={f.id} className={`chip ${filter === f.id ? "active" : ""}`} onClick={() => setFilter(f.id)}>
            {t(`school.filter.${f.id}`)}
          </button>
        ))}
      </div>

      <div className="tile-grid">
        {shown.map((l) => (
          <LessonTile key={l.id} lesson={l} state={progress[l.id]} />
        ))}
      </div>
    </main>
  )
}
