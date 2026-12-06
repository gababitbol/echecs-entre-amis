// Bloc qui pulse pendant le chargement, à la forme du contenu attendu.
export default function Skeleton({ width = "100%", height = 16, radius = "var(--radius-sm)", className = "" }) {
  return <span className={`ui-skeleton ${className}`.trim()} style={{ width, height, borderRadius: radius }} aria-hidden="true" />
}
