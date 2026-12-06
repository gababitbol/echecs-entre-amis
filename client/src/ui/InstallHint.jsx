import { useEffect, useState } from "react"
import Icon from "../components/Icons.jsx"

// Après la 2e visite : invitation discrète à mettre Fou du Roi sur l'écran d'accueil.
// Android / Chrome : vrai bouton « Installer ». iPhone : l'explication (Partager → Sur l'écran d'accueil).
// Fermée une fois = plus jamais montrée.
const KEY = "installHint"
let deferred = null
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferred = e })
}

function countVisit() {
  try {
    if (!sessionStorage.getItem("visitCounted")) {
      sessionStorage.setItem("visitCounted", "1")
      localStorage.setItem("visits", String(Number(localStorage.getItem("visits") || 0) + 1))
    }
    return Number(localStorage.getItem("visits") || 0)
  } catch { return 0 }
}

const standalone = () =>
  typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true)
const isIOS = () => typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent)

export default function InstallHint() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const visits = countVisit()
    let dismissed = false
    try { dismissed = localStorage.getItem(KEY) === "done" } catch { /* rien */ }
    if (visits >= 2 && !dismissed && !standalone()) {
      const t = setTimeout(() => setShow(true), 4000) // pas dès l'arrivée
      return () => clearTimeout(t)
    }
  }, [])
  if (!show) return null
  const close = () => { try { localStorage.setItem(KEY, "done") } catch { /* rien */ } setShow(false) }
  const install = async () => {
    if (!deferred) return
    deferred.prompt()
    await deferred.userChoice.catch(() => null)
    deferred = null
    close()
  }
  return (
    <div className="install-hint" role="region" aria-label="Installer l'appli">
      <img src="/brand/icon-192.png" alt="" width="40" height="40" />
      <div className="install-text">
        <strong>Ajoute Fou du Roi à ton écran d'accueil</strong>
        {isIOS() ? (
          <small>Touche <Icon name="share" size={14} /> Partager, puis « Sur l'écran d'accueil ».</small>
        ) : (
          <small>Il s'ouvre comme une appli, en plein écran.</small>
        )}
      </div>
      {!isIOS() && deferred && <button className="ui-btn ui-btn-primary install-go" onClick={install}>Installer</button>}
      <button className="ui-icon-btn install-close" onClick={close} aria-label="Fermer">
        <Icon name="plus" size={18} />
      </button>
    </div>
  )
}
