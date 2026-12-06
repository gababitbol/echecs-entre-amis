// Bouton commun. Variantes : primary | secondary | ghost | danger.
// Rendu en <a> si href est donné (lien), sinon <button>.
export default function Button({ variant = "secondary", loading = false, disabled = false, wide = false, icon = null, href, className = "", children, ...rest }) {
  const cls = `ui-btn ui-btn-${variant}${wide ? " ui-btn-wide" : ""}${loading ? " is-loading" : ""} ${className}`.trim()
  const inner = (
    <>
      {loading ? <span className="ui-spinner" aria-hidden="true" /> : icon}
      <span className="ui-btn-label">{children}</span>
    </>
  )
  if (href && !disabled) return <a className={cls} href={href} aria-busy={loading || undefined} {...rest}>{inner}</a>
  return (
    <button type="button" className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {inner}
    </button>
  )
}
