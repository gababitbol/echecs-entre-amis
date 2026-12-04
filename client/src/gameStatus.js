// Résumé de l'état d'une partie chess.js, réutilisé par le local et (plus tard) le serveur.
export function getGameStatus(game) {
  const turn = game.turn()
  const other = turn === "w" ? "b" : "w"
  if (game.isCheckmate()) return { over: true, reason: "checkmate", winner: other }
  if (game.isStalemate()) return { over: true, reason: "stalemate", winner: null }
  if (game.isThreefoldRepetition()) return { over: true, reason: "repetition", winner: null }
  if (game.isInsufficientMaterial()) return { over: true, reason: "material", winner: null }
  if (game.isDraw()) return { over: true, reason: "fifty", winner: null }
  return { over: false, check: game.inCheck(), turn }
}
