import Button from "./Button.jsx"

// Erreur : un message humain et un bouton « Réessayer ».
export default function ErrorState({ title = "Oups, ça n'a pas marché", text = "Vérifie ta connexion, puis réessaie.", onRetry }) {
  return (
    <div className="ui-error-state" role="alert">
      <img src="/brand/mark.svg" alt="" width="72" height="72" />
      <strong>{title}</strong>
      <p>{text}</p>
      {onRetry && <Button variant="primary" onClick={onRetry}>Réessayer</Button>}
    </div>
  )
}
