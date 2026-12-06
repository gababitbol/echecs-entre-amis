import { useRef, useState } from "react"
import { useDialog } from "./useDialog.js"

// Fenêtre qui monte du bas. Se ferme : fond, Échap, ou glisser vers le bas (> 80 px).
export default function Sheet({ children, onClose, label }) {
  const ref = useDialog(onClose)
  const start = useRef(null)
  const [drag, setDrag] = useState(0)
  const dragRef = useRef(0)
  const onPointerDown = (e) => {
    // On ne glisse que depuis la poignée ou quand le contenu est en haut.
    if (ref.current && ref.current.scrollTop > 0 && !e.target.closest(".sheet-grip")) return
    // Pas depuis un bouton : un simple appui doit rester un clic.
    if (e.target.closest("button, a, input, textarea, select") && !e.target.closest(".sheet-grip")) return
    start.current = e.clientY
    dragRef.current = 0
    e.currentTarget.setPointerCapture?.(e.pointerId) // le geste continue même si le doigt sort de la fenêtre
  }
  const onPointerMove = (e) => {
    if (start.current == null) return
    dragRef.current = Math.max(0, e.clientY - start.current)
    setDrag(dragRef.current)
  }
  const onPointerUp = () => {
    if (start.current == null) return
    start.current = null
    const moved = dragRef.current
    dragRef.current = 0
    setDrag(0)
    if (moved > 80) onClose()
  }
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        ref={ref}
        className={`sheet${drag ? " is-dragging" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        style={drag ? { transform: `translateY(${drag}px)` } : undefined}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className="sheet-grip" />
        {children}
      </div>
    </div>
  )
}
