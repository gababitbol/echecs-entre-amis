// Options d'une salle entre amis qui demandent l'accord des DEUX joueurs.
// Avant le 1er coup, chacun coche ; dès que les deux sont d'accord, l'option est active.
import { socket } from "../net.js"

export const OPTIONS_SALLE = [
  { id: "fou", nom: "Fou commentateur", icone: "🃏", aide: "Le Fou commente le match pour vous deux." },
  { id: "jokers", nom: "Partie avec jokers", icone: "✨", aide: "Chacun peut utiliser ses jokers du jour." },
]

export default function OptionsSalle({ state, me, compact }) {
  const opp = me === "w" ? "b" : "w"
  const o = state.options ?? {}
  const modifiable = state.history.length === 0 && state.status !== "over" && me !== "spectator"
  // pendant la partie : seulement ce qui est actif, en petit
  if (!modifiable) {
    const actives = OPTIONS_SALLE.filter((x) => o[x.id]?.actif)
    if (!actives.length) return null
    return <p className="salle-options-actives">{actives.map((x) => `${x.icone} ${x.nom}`).join(" · ")}</p>
  }
  // pendant la partie, avant le 1er coup : on ne montre que si quelqu'un a proposé quelque chose
  if (compact && !OPTIONS_SALLE.some((x) => o[x.id]?.w || o[x.id]?.b)) return null
  return (
    <div className="salle-options" role="group" aria-label="Options de la partie (les deux joueurs doivent être d'accord)">
      {OPTIONS_SALLE.map((x) => {
        const moi = !!o[x.id]?.[me]
        const lui = !!o[x.id]?.[opp]
        const etat = o[x.id]?.actif ? "Actif : vous êtes d'accord tous les deux" : lui ? "Ton ami le propose" : moi ? "En attente de ton ami" : "Désactivé"
        return (
          <label key={x.id} className={`salle-option ${o[x.id]?.actif ? "on" : ""}`}>
            <input type="checkbox" checked={moi} onChange={(e) => socket.emit("room:option", { name: x.id, value: e.target.checked })} />
            <span className="salle-option-txt">
              <b>{x.icone} {x.nom}</b>
              <small>{x.aide} {etat}.</small>
            </span>
          </label>
        )
      })}
    </div>
  )
}
