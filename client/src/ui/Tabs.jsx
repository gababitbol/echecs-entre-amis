// Onglets en haut de page. items = [{ id, label }].
export default function Tabs({ items, value, onChange, label }) {
  const onKey = (e) => {
    const i = items.findIndex((t) => t.id === value)
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = items[(i + step + items.length) % items.length]
    onChange(next.id)
    e.currentTarget.parentElement.querySelector(`[data-id="${next.id}"]`)?.focus()
  }
  return (
    <div className="ui-tabs" role="tablist" aria-label={label}>
      {items.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          data-id={t.id}
          aria-selected={t.id === value}
          tabIndex={t.id === value ? 0 : -1}
          className={`ui-tab${t.id === value ? " is-active" : ""}`}
          onClick={() => onChange(t.id)}
          onKeyDown={onKey}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}
