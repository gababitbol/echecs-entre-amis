import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm"
import {
  Chessboard, COLOR, INPUT_EVENT_TYPE, FEN
} from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/Chessboard.js"
import { Markers, MARKER_TYPE } from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/extensions/markers/Markers.js"
import {
  PromotionDialog, PROMOTION_DIALOG_RESULT_TYPE
} from "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/src/extensions/promotion-dialog/PromotionDialog.js"

const chess = new Chess()

const board = new Chessboard(document.getElementById("board"), {
  position: FEN.start,
  assetsUrl: "https://cdn.jsdelivr.net/npm/cm-chessboard@8.15.8/assets/",
  style: { cssClass: "default", showCoordinates: true },
  extensions: [
    { class: Markers, props: { autoMarkers: MARKER_TYPE.frame } },
    { class: PromotionDialog }
  ]
})

const statusEl = document.getElementById("status")
const movesEl = document.getElementById("moves")
const overlay = document.getElementById("overlay")
const overlayTitle = document.getElementById("overlay-title")
const overlayText = document.getElementById("overlay-text")

const colorName = (c) => (c === "w" ? "Blancs" : "Noirs")

// ---------- Saisie des coups ----------

function inputHandler(event) {
  switch (event.type) {
    case INPUT_EVENT_TYPE.moveInputStarted: {
      // On ne peut prendre qu'une pièce du camp au trait qui a au moins un coup légal
      const moves = chess.moves({ square: event.squareFrom, verbose: true })
      board.removeLegalMovesMarkers()
      board.addLegalMovesMarkers(moves)
      return moves.length > 0
    }

    case INPUT_EVENT_TYPE.validateMoveInput: {
      board.removeLegalMovesMarkers()
      const legal = chess.moves({ square: event.squareFrom, verbose: true })
        .filter((m) => m.to === event.squareTo)

      if (legal.length === 0) return false // coup illégal : refusé, la pièce revient

      // Promotion : demander la pièce
      if (legal[0].promotion) {
        const color = chess.turn() === "w" ? COLOR.white : COLOR.black
        board.showPromotionDialog(event.squareTo, color, (result) => {
          if (result.type === PROMOTION_DIALOG_RESULT_TYPE.pieceSelected) {
            playMove({ from: event.squareFrom, to: event.squareTo, promotion: result.piece.charAt(1) })
          } else {
            board.setPosition(chess.fen(), true)
          }
        })
        return true
      }

      playMove({ from: event.squareFrom, to: event.squareTo })
      return true
    }

    case INPUT_EVENT_TYPE.moveInputCanceled:
      board.removeLegalMovesMarkers()
      break
  }
}

function playMove(move) {
  try {
    chess.move(move) // chess.js lève une exception si le coup est illégal
  } catch {
    board.setPosition(chess.fen(), true)
    return
  }
  // Met à jour l'affichage (roque, prise en passant, promotion)
  setTimeout(() => board.setPosition(chess.fen(), true))
  update()
}

// ---------- État de la partie ----------

function findKing(color) {
  for (const row of chess.board()) {
    for (const sq of row) {
      if (sq && sq.type === "k" && sq.color === color) return sq.square
    }
  }
}

function update() {
  board.removeMarkers(MARKER_TYPE.circleDanger)
  statusEl.classList.remove("check")
  overlay.hidden = true

  const turn = chess.turn()

  if (chess.inCheck()) {
    board.addMarker(MARKER_TYPE.circleDanger, findKing(turn))
    statusEl.classList.add("check")
  }

  if (chess.isCheckmate()) {
    const winner = colorName(turn === "w" ? "b" : "w")
    statusEl.textContent = `Échec et mat ! Les ${winner} gagnent.`
    endGame("Échec et mat !", `Les ${winner} gagnent la partie.`)
  } else if (chess.isStalemate()) {
    statusEl.textContent = "Pat : partie nulle."
    endGame("Pat", "Le joueur au trait n'a aucun coup légal. Partie nulle.")
  } else if (chess.isThreefoldRepetition()) {
    statusEl.textContent = "Nulle par triple répétition."
    endGame("Partie nulle", "Triple répétition de la position.")
  } else if (chess.isInsufficientMaterial()) {
    statusEl.textContent = "Nulle : matériel insuffisant."
    endGame("Partie nulle", "Plus assez de matériel pour mater.")
  } else if (chess.isDraw()) {
    statusEl.textContent = "Nulle (règle des 50 coups)."
    endGame("Partie nulle", "Règle des 50 coups.")
  } else {
    if (!board.isMoveInputEnabled()) board.enableMoveInput(inputHandler)
    statusEl.textContent = chess.inCheck()
      ? `Échec ! Aux ${colorName(turn)} de jouer`
      : `Aux ${colorName(turn)} de jouer`
  }

  renderHistory()
}

function endGame(title, text) {
  board.disableMoveInput()
  overlayTitle.textContent = title
  overlayText.textContent = text
  overlay.hidden = false
}

function renderHistory() {
  const history = chess.history()
  movesEl.innerHTML = ""
  for (let i = 0; i < history.length; i += 2) {
    const li = document.createElement("li")
    li.innerHTML = `<span>${history[i]}</span><span>${history[i + 1] ?? ""}</span>`
    movesEl.appendChild(li)
  }
}

// ---------- Boutons ----------

function newGame() {
  chess.reset()
  board.setPosition(chess.fen(), true)
  update()
}

document.getElementById("btn-new").addEventListener("click", newGame)
document.getElementById("overlay-new").addEventListener("click", newGame)

document.getElementById("btn-undo").addEventListener("click", () => {
  if (chess.undo()) {
    board.setPosition(chess.fen(), true)
    update()
  }
})

document.getElementById("btn-flip").addEventListener("click", () => {
  const next = board.getOrientation() === COLOR.white ? COLOR.black : COLOR.white
  board.setOrientation(next)
})

update()
