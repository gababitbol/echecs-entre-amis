// Petite étiquette. Variantes : neutral | accent | gold | danger.
export default function Badge({ variant = "neutral", children, className = "" }) {
  return <span className={`ui-badge ui-badge-${variant} ${className}`.trim()}>{children}</span>
}
