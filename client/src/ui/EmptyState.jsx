// Écran vide : le Fou + une phrase + un bouton (remplace FouEmpty).
import FouImg from "../fou/FouImg.jsx"
export default function EmptyState({ title, text, action }) {
  return (
    <div className="fou-empty">
      <FouImg humeur="endormi" size={88} />
      <strong>{title}</strong>
      {text && <p>{text}</p>}
      {action}
    </div>
  )
}
