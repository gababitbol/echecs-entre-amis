import { useEffect, useState } from "react"

// toast("Lien copié") depuis n'importe où ; <ToastHost /> est monté une fois dans App.
const listeners = new Set()
let nextId = 1
export function toast(text, { ms = 2400 } = {}) {
  const item = { id: nextId++, text, ms }
  listeners.forEach((l) => l(item))
}

export default function ToastHost() {
  const [items, setItems] = useState([])
  useEffect(() => {
    const add = (item) => {
      setItems((list) => [...list.slice(-2), item])
      setTimeout(() => setItems((list) => list.filter((i) => i.id !== item.id)), item.ms)
    }
    listeners.add(add)
    return () => listeners.delete(add)
  }, [])
  return (
    <div className="ui-toasts" role="status" aria-live="polite">
      {items.map((i) => <div key={i.id} className="ui-toast">{i.text}</div>)}
    </div>
  )
}
