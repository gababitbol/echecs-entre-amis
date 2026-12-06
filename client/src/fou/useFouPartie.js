// Le Fou commente une partie contre lui : après chaque coup du joueur, à la fin, et s'il traîne.
import { useEffect, useRef } from "react"
import { Chess } from "chess.js"
import { analyse } from "../engine.js"
import { dire, nouvellePartie, defaitesDaffilee, noterResultat } from "./fou.js"
import { remarquer, enCp } from "./commentaire.js"

export function useFouPartie({ moves, me, over, winner, resigned, mate, onMonTour }) {
  const notes = useRef({}) // fen → { cp, mat, best } vu par le joueur
  const deja = useRef(new Set())
  const finDejaLa = useRef(over)

  useEffect(() => { nouvellePartie({ calme: defaitesDaffilee() >= 3 }) }, [])

  useEffect(() => {
    if (over) return
    const g = new Chess()
    for (const san of moves) g.move(san)
    const fen = g.fen()
    const monTour = g.turn() === me
    const numero = me === "w" ? Math.ceil(moves.length / 2) : Math.floor(moves.length / 2)
    let fini = false
    analyse(fen, { depth: 9 }).then((r) => {
      const cp = monTour ? enCp(r) : -enCp(r)
      notes.current[fen] = { cp, mat: monTour && r.mate > 0 ? r.mate : null, best: r.move }
      if (fini) return
      if (monTour) {
        // position d'avant le coup adverse (après mon coup précédent) : pour mesurer ce qu'il vient de laisser
        const prev = new Chess()
        for (const san of moves.slice(0, -1)) prev.move(san)
        onMonTour?.(fen, notes.current[fen], moves.length ? notes.current[prev.fen()] : null)
        return
      }
      if (moves.length === 0) return
      // la position vient de mon coup : on compare avec la position d'avant
      const avantG = new Chess()
      for (const san of moves.slice(0, -1)) avantG.move(san)
      const coup = g.history({ verbose: true }).at(-1) ?? avantG.move(moves.at(-1))
      const r2 = remarquer({ fenApres: fen, coup, me, numero, avant: notes.current[avantG.fen()], apres: notes.current[fen], deja: deja.current })
      if (r2 && dire(r2.situation, { coup: numero, piece: r2.piece })) deja.current.add(r2.situation)
    }).catch(() => {})
    // trop long à jouer → « le temps file » (une fois par partie)
    const t = monTour && !deja.current.has("temps") ? setTimeout(() => { if (dire("temps", { coup: numero })) deja.current.add("temps") }, 45000) : null
    return () => { fini = true; clearTimeout(t) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moves.length, over])

  // Fin de partie (pas quand on recharge une partie déjà finie)
  useEffect(() => {
    if (!over) { finDejaLa.current = false; return }
    if (finDejaLa.current) return
    finDejaLa.current = true
    if (!resigned && !winner) return // nulle
    const gagne = !resigned && winner === me
    noterResultat(gagne)
    if (gagne) dire(mate && Math.random() < 0.5 ? "mat" : "victoire")
    else dire(defaitesDaffilee() >= 3 ? "serie" : "defaite")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over])
}
