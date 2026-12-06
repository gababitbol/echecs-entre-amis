import { forwardRef } from "react"

// 4 grandes cases pour le code d'une salle. Un seul champ (invisible) derrière,
// avec le clavier numérique ; onComplete dès le 4e chiffre, sans bouton « Valider ».
const CodeBoxes = forwardRef(function CodeBoxes({ value, onChange, onComplete, autoFocus, label = "Code de la salle" }, ref) {
  return (
    <label className="code-boxes">
      <input
        ref={ref}
        className="code-boxes-input"
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="one-time-code"
        autoFocus={autoFocus}
        maxLength={4}
        value={value}
        aria-label={label}
        onChange={(e) => {
          const v = e.target.value.replace(/\D/g, "").slice(0, 4)
          onChange(v)
          if (v.length === 4) onComplete(v)
        }}
      />
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={`code-box ${value[i] ? "filled" : ""} ${i === Math.min(value.length, 3) ? "current" : ""}`} aria-hidden="true">
          {value[i] ?? ""}
        </span>
      ))}
    </label>
  )
})
export default CodeBoxes
