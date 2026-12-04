import { Link } from "../router.jsx"
import { t } from "../i18n/index.js"

export default function Home() {
  return (
    <main className="page home">
      <p className="home-tagline">{t("home.tagline")}</p>
      <div className="home-actions">
        <Link to="/creer" className="big-btn primary">
          <span className="big-icon">＋</span>
          <span>
            <strong>{t("home.create")}</strong>
            <small>{t("home.create.sub")}</small>
          </span>
        </Link>
        <Link to="/rejoindre" className="big-btn">
          <span className="big-icon">⌨</span>
          <span>
            <strong>{t("home.join")}</strong>
            <small>{t("home.join.sub")}</small>
          </span>
        </Link>
        <div className="big-btn disabled" aria-disabled="true">
          <span className="big-icon">🎓</span>
          <span>
            <strong>{t("home.school")}</strong>
            <small>{t("home.soon")}</small>
          </span>
        </div>
      </div>
      <Link to="/local" className="text-link">{t("home.local")}</Link>
    </main>
  )
}
