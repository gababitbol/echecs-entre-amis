import { navigate } from "../router.jsx"
import { FREE_PER_DAY, TRIAL_DAYS } from "../club.js"

// La carte « Tu veux la suite ? » : après les vidéos gratuites du jour.
export default function Paywall({ onLater, compact }) {
  return (
    <div className={`paywall ${compact ? "compact" : ""}`} role="dialog" aria-label="Rejoins le Club">
      <img src="/brand/mark.svg" alt="" width="64" height="64" />
      <strong>Tu veux la suite ?</strong>
      <p>Tu as regardé tes {FREE_PER_DAY} vidéos gratuites du jour. Le Club débloque toutes les leçons, sans limite.</p>
      <button className="cta-friend paywall-cta" onClick={() => navigate("/club")}>Rejoindre le Club · {TRIAL_DAYS} jours gratuits</button>
      <button className="btn ghost wide" onClick={onLater ?? (() => navigate("/jouer"))}>Revenir demain gratuitement</button>
    </div>
  )
}
