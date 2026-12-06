// Bouton rond avec seulement une icône : aria-label obligatoire, zone tactile ≥ 44 px.
export default function IconButton({ label, children, className = "", ...rest }) {
  if (!label && import.meta.env.DEV) console.warn("IconButton : aria-label manquant")
  return (
    <button type="button" className={`ui-icon-btn ${className}`.trim()} aria-label={label} title={label} {...rest}>
      {children}
    </button>
  )
}
