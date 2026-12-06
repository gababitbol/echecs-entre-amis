// Écran vide : le Fou + une phrase + un bouton (remplace FouEmpty).
export default function EmptyState({ title, text, action }) {
  return (
    <div className="fou-empty">
      <img src="/brand/mark.svg" alt="" width="88" height="88" />
      <strong>{title}</strong>
      {text && <p>{text}</p>}
      {action}
    </div>
  )
}
