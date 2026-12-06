// Salle entre amis : le Fou commentateur (si les deux joueurs l'ont coché) et les jokers (idem).
// Stockfish note chaque position (dans le navigateur) ; après chaque coup, on regarde ce que
// le joueur qui vient de jouer a fait (mêmes règles que contre le bot, mais commentées « en match »).
import { useEffect, useRef, useState } from "react"
import { Chess } from "chess.js"
import { analyse } from "../engine.js"
import { dire, nouvellePartie } from "./fou.js"
import { remarquer, enCp } from "./commentaire.js"
import { carteDuPiege, carteDuMotif, motifDuGain } from "../jokers.js"

const EN_MATCH = { gaffe: "matchGaffe", enPrise: "matchEnPrise", matRate: "matchMatRate", beauCoup: "matchBeau", roque: "matchRoque", dameTot: "matchDameTot" }
const CAMP = { w: "blancs", b: "noirs" }

// moves : coups (SAN) de la partie ; me : ma couleur ; fou / jokers : options actives (les deux d'accord)
export function useSalleFou({ moves, me, fou, jokers, over, partieId }) {
  const notes = useRef({}) // fen → note vue par le camp qui a le trait : { cp, mat, best }
  const deja = useRef({ w: new Set(), b: new Set() })
  const [chance, setChance] = useState(null) // { fen, carte, best } quand c'est à moi
  const n = moves?.length ?? 0
  const auChargement = useRef(null) // nombre de coups quand on arrive (on ne commente pas le passé)
  if (auChargement.current === null && moves) auChargement.current = n

  useEffect(() => {
    nouvellePartie()
    notes.current = {}
    deja.current = { w: new Set(), b: new Set() }
  }, [partieId])

  useEffect(() => {
    if (!moves || (!fou && !jokers)) return
    const g = new Chess()
    for (const san of moves) g.move(san)
    const fen = g.fen()
    // le mat se voit sans Stockfish (et Stockfish n'a rien à dire sur une position finie)
    if (g.isCheckmate()) { if (fou && n !== auChargement.current) dire("matchMat", { camp: CAMP[g.turn() === "w" ? "b" : "w"] }); return }
    if (over || g.isGameOver()) return
    const avantG = new Chess()
    for (const san of moves.slice(0, -1)) avantG.move(san)
    let fini = false
    analyse(fen, { depth: 9 }).then((r) => {
      notes.current[fen] = { cp: enCp(r), mat: r.mate > 0 ? r.mate : null, best: r.move }
      if (fini) return
      // jokers : c'est à moi, une carte colle à la position ou il y a un gain net ?
      if (jokers && g.turn() === me) {
        const note = notes.current[fen]
        // ce que j'avais avant le coup adverse (vu par moi) : il est noté du côté adverse, donc on inverse
        const avAdv = notes.current[avantG.fen()]
        const avant = avAdv ? { cp: -avAdv.cp } : null
        let carte = carteDuPiege(fen, me)
        if (!carte && avant && (note.mat || note.cp - avant.cp >= 200)) carte = carteDuMotif(motifDuGain(note.cp - avant.cp, note.mat))
        setChance({ fen, carte, best: note.best })
      }
      // Fou commentateur : le coup qui vient d'être joué, vu par celui qui l'a joué
      if (fou && n > 0 && n !== auChargement.current) {
        const qui = avantG.turn() // camp qui vient de jouer
        const avantNote = notes.current[avantG.fen()] // vue par « qui » (il avait le trait)
        const apresNote = notes.current[fen] // vue par l'adversaire → on inverse
        const coup = avantG.move(moves.at(-1))
        const numero = Math.ceil(n / 2)
        const r2 = remarquer({
          fenApres: fen, coup, me: qui, numero,
          avant: avantNote, apres: apresNote ? { cp: -apresNote.cp, mat: null, best: null } : undefined,
          deja: deja.current[qui],
        })
        if (r2 && EN_MATCH[r2.situation] && dire(EN_MATCH[r2.situation], { coup: n, camp: CAMP[qui] })) deja.current[qui].add(r2.situation)
      }
    }).catch(() => {})
    return () => { fini = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, over, fou, jokers])

  return { chance }
}
