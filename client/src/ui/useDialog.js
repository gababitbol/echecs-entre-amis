import { useEffect, useRef } from "react"

// Comportement commun des fenêtres (Sheet, Modal) : Échap ferme,
// le focus reste piégé dedans, et revient où il était à la fermeture.
export function useDialog(onClose) {
  const ref = useRef(null)
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const before = document.activeElement
    const box = ref.current
    const focusables = () => [...(box?.querySelectorAll('button:not(:disabled), [href], input:not(:disabled), select, textarea, [tabindex]:not([tabindex="-1"])') ?? [])]
    ;(focusables()[0] ?? box)?.focus({ preventScroll: true })
    const onKey = (e) => {
      if (e.key === "Escape") { e.stopPropagation(); close.current?.() }
      if (e.key !== "Tab" || !box) return
      const f = focusables()
      if (!f.length) { e.preventDefault(); return }
      const first = f[0], last = f[f.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      if (before && before.focus) before.focus({ preventScroll: true })
    }
  }, [])
  return ref
}
