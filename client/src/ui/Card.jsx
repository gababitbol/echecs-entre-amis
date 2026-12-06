// Surface. Cliquable seulement en <a> (href) ou en <button> (onClick), jamais une div cliquable.
export default function Card({ href, onClick, className = "", children, ...rest }) {
  const cls = `ui-card${href || onClick ? " ui-card-action" : ""} ${className}`.trim()
  if (href) return <a className={cls} href={href} {...rest}>{children}</a>
  if (onClick) return <button type="button" className={cls} onClick={onClick} {...rest}>{children}</button>
  return <div className={cls} {...rest}>{children}</div>
}
