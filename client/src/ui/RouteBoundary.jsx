import { Component } from "react"
import ErrorState from "./ErrorState.jsx"
import { replique } from "../fou/fou.js"

// Filet de sécurité des pages chargées à la demande : si le morceau de page ne
// se télécharge pas (hors ligne, mise à jour du site…), on n'écrase pas l'appli :
// le Fou explique et propose « Réessayer ».
export default class RouteBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(err) { console.warn("Page non chargée :", err?.message) }
  render() {
    if (!this.state.failed) return this.props.children
    const offline = typeof navigator !== "undefined" && navigator.onLine === false
    return (
      <main className="page form-page">
        <ErrorState
          title={offline ? "Tu es hors ligne" : "Cette page n'a pas voulu s'ouvrir"}
          text={offline ? "Même un Fou a besoin d'Internet pour aller chercher cette page. Reconnecte-toi, puis réessaie." : `« ${replique("erreur")} » Réessaie, ça devrait passer.`}
          onRetry={() => location.reload()}
        />
      </main>
    )
  }
}
