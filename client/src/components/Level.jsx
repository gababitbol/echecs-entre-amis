import { t } from "../i18n/index.js"

// Jauge de niveau d'une leçon (1 à 3 barres).
export default function Level({ value }) {
  return (
    <span className="level" role="img" aria-label={t("school.level", { n: value })}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={i <= value ? "on" : ""} />
      ))}
    </span>
  )
}
