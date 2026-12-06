import { useEffect, useMemo, useRef, useState } from "react"
import { Chessboard } from "react-chessboard"
import { Chess } from "chess.js"
import PromotionPicker from "./PromotionPicker.jsx"
import { cssVar } from "../ui/cssVar.js"

// Plateau réutilisable (local, salles, leçons).
// Il ne modifie jamais la partie lui-même : il propose un coup via onMove,
// et c'est le parent (ou plus tard le serveur) qui décide.
//
// props :
//   fen          position à afficher
//   orientation  "white" | "black"
//   lastMove     { from, to } ou null
//   movableColor "w" | "b" | "both" | "none" : qui a le droit de bouger ici
//   onMove       ({ from, to, promotion }) => boolean (true = coup accepté)
//   arrows       [{ from, to, color? }] flèches imposées (leçons)
//   highlights   { e4: "good" | "bad" } cases colorées en plus (leçons)
// « Réduire les animations » du téléphone : pièces posées sans glisser, pas de pulsation
const reduceMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches

export default function GameBoard({
  fen, orientation = "white", lastMove = null, movableColor = "both", onMove, arrows = null, highlights = null,
}) {
  const [selected, setSelected] = useState(null)
  const [promotion, setPromotion] = useState(null) // { from, to, color }

  // Instance chess.js en lecture seule, pour connaître les coups légaux.
  const game = useMemo(() => new Chess(fen), [fen])
  const turn = game.turn()
  const canPlay = movableColor === "both" || movableColor === turn

  const legalTargets = useMemo(() => {
    if (!selected) return []
    return game.moves({ square: selected, verbose: true })
  }, [game, selected])

  function ownPiece(square) {
    const p = game.get(square)
    return p && p.color === turn
  }

  // Essaie le coup ; ouvre la fenêtre de promotion si besoin.
  function attempt(from, to) {
    const moves = game.moves({ square: from, verbose: true }).filter((m) => m.to === to)
    if (moves.length === 0) return false // coup illégal → refusé
    setSelected(null)
    if (moves[0].promotion) {
      setPromotion({ from, to, color: turn })
      return false // la pièce revient le temps de choisir
    }
    return onMove({ from, to })
  }

  function handleDrop({ sourceSquare, targetSquare }) {
    if (!canPlay || !targetSquare) return false
    return attempt(sourceSquare, targetSquare)
  }

  function handleSquareClick({ square }) {
    if (!canPlay) return
    if (selected && selected !== square && legalTargets.some((m) => m.to === square)) {
      attempt(selected, square)
      return
    }
    // Un clic peut être précédé d'un mini "début de glisser" qui a déjà
    // sélectionné la pièce : recliquer sur sa pièce la garde donc sélectionnée.
    setSelected(ownPiece(square) ? square : null)
  }

  // Couleurs des cases : dernier coup, sélection, coups possibles, échec.
  const squareStyles = {}
  if (lastMove) {
    squareStyles[lastMove.from] = { background: "var(--sq-last)" }
    squareStyles[lastMove.to] = { background: "var(--sq-last)" }
  }
  for (const [sq, kind] of Object.entries(highlights ?? {})) {
    squareStyles[sq] = { background: kind === "bad" ? "var(--sq-bad)" : "var(--sq-good)" }
  }
  if (game.inCheck()) {
    const king = findKing(game, turn)
    if (king) {
      squareStyles[king] = {
        background: "radial-gradient(circle, var(--sq-check-1) 0%, var(--sq-check-2) 45%, var(--sq-check-3) 80%)",
        boxShadow: "inset 0 0 0 3px var(--sq-check-ring)",
        animation: reduceMotion() ? "none" : "check-pulse 1s ease-in-out 3",
      }
    }
  }
  if (selected) {
    squareStyles[selected] = { ...squareStyles[selected], background: "var(--sq-selected)" }
    for (const m of legalTargets) {
      const capture = game.get(m.to)
      squareStyles[m.to] = {
        ...squareStyles[m.to],
        background: capture
          ? "radial-gradient(circle, transparent 58%, var(--sq-hint) 60%)"
          : "radial-gradient(circle, var(--sq-hint) 24%, transparent 26%)",
      }
    }
  }

  // Les pièces de react-chessboard sont des « boutons » sans nom : on leur en donne un
  // (« Cavalier blanc en g1 ») pour les lecteurs d'écran, et on le tient à jour.
  const shell = useRef(null)
  useEffect(() => {
    const el = shell.current
    if (!el) return
    const NAMES = { p: "Pion", n: "Cavalier", b: "Fou", r: "Tour", q: "Dame", k: "Roi" }
    const label = () => {
      const pos = new Chess(fen)
      for (const btn of el.querySelectorAll('[data-square] [role="button"]')) {
        const sq = btn.closest("[data-square]").dataset.square
        const pc = pos.get(sq)
        const name = pc ? `${NAMES[pc.type]} ${pc.color === "w" ? "blanc" : "noir"} en ${sq}` : `Case ${sq}`
        if (btn.getAttribute("aria-label") !== name) btn.setAttribute("aria-label", name)
      }
    }
    label()
    const mo = new MutationObserver(label)
    mo.observe(el, { childList: true, subtree: true })
    return () => mo.disconnect()
  }, [fen])

  return (
    <div className="board-shell" ref={shell}>
      <Chessboard
        options={{
          position: fen,
          boardOrientation: orientation,
          onPieceDrop: handleDrop,
          onSquareClick: handleSquareClick,
          onPieceDrag: ({ square }) => square && ownPiece(square) && setSelected(square),
          canDragPiece: ({ piece }) => canPlay && piece.pieceType[0] === turn,
          squareStyles,
          animationDurationInMs: reduceMotion() ? 0 : 160,
          allowDrawingArrows: !arrows,
          ...(arrows && {
            arrows: arrows.map((a) => ({ startSquare: a.from, endSquare: a.to, color: cssVar(a.color ?? "--arrow") })),
          }),
          lightSquareStyle: { backgroundColor: "var(--sq-light)" },
          darkSquareStyle: { backgroundColor: "var(--sq-dark)" },
          lightSquareNotationStyle: { color: "var(--sq-dark)", fontWeight: 600 },
          darkSquareNotationStyle: { color: "var(--sq-light)", fontWeight: 600 },
          dropSquareStyle: { boxShadow: "inset 0 0 0 4px var(--sq-hint)" },
          boardStyle: { borderRadius: "8px", overflow: "hidden" },
        }}
      />
      {promotion && (
        <PromotionPicker
          color={promotion.color}
          onPick={(piece) => {
            const { from, to } = promotion
            setPromotion(null)
            onMove({ from, to, promotion: piece })
          }}
          onCancel={() => setPromotion(null)}
        />
      )}
    </div>
  )
}

function findKing(game, color) {
  for (const row of game.board()) {
    for (const sq of row) {
      if (sq && sq.type === "k" && sq.color === color) return sq.square
    }
  }
  return null
}
