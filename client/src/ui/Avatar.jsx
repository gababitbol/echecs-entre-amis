// Initiale dans un rond, avec un anneau à la couleur de la ceinture (1 à 7).
export default function Avatar({ name = "", belt = 1, size = 48 }) {
  const initial = (name.trim()[0] || "?").toUpperCase()
  return (
    <span className="ui-avatar" style={{ width: size, height: size, fontSize: size * 0.42, "--ring": `var(--belt-${belt})` }} aria-label={name || undefined} role={name ? "img" : undefined}>
      {initial}
    </span>
  )
}
