// Barre et anneau de progression. value entre 0 et 1.
const clamp = (v) => Math.max(0, Math.min(1, v || 0))

export function ProgressBar({ value, label }) {
  const pct = Math.round(clamp(value) * 100)
  return (
    <div className="ui-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}>
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}

export function ProgressRing({ value, size = 48, stroke = 5, label, children }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = Math.round(clamp(value) * 100)
  return (
    <span className="ui-ring" style={{ width: size, height: size }} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="ui-ring-track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} fill="none" />
        <circle className="ui-ring-fill" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} fill="none" strokeDasharray={c} strokeDashoffset={c * (1 - clamp(value))} strokeLinecap="round" />
      </svg>
      {children != null && <span className="ui-ring-label">{children}</span>}
    </span>
  )
}
