import { useEffect, useState } from "react"

// Bandeau visible seulement hors ligne. Monté une fois dans App.
export default function OfflineBanner() {
  const [offline, setOffline] = useState(typeof navigator !== "undefined" && navigator.onLine === false)
  useEffect(() => {
    const on = () => setOffline(false)
    const off = () => setOffline(true)
    window.addEventListener("online", on)
    window.addEventListener("offline", off)
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off) }
  }, [])
  if (!offline) return null
  return <div className="ui-offline" role="status">Pas de connexion. Ça reprend tout seul dès que le réseau revient.</div>
}
