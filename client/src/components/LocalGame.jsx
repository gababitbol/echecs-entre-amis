import { useRef, useState } from "react"
import { Chess } from "chess.js"
import GameBoard from "./GameBoard.jsx"
import MoveList from "./MoveList.jsx"
import { getGameStatus } from "../gameStatus.js"
import { sounds } from "../sounds.js"
import { t } from "../i18n/index.js"

// Étape 1 : deux joueurs sur le même écran.
export default function LocalGame() {
  const gameRef = useRef(new Chess())
  const [fen, setFen] = useState(gameRef.current.fen())
  const [lastMove, setLastMove] = useState(null)
  const [orientation, setOrientation] = useState("white")
  const [autoFlip, setAutoFlip] = useState(false)
  const [overlayClosed, setOverlayClosed] = useState(false)

  const game = gameRef.current
  const status = getGameStatus(game)

  function sync(move) {
    setFen(game.fen())
    setLastMove(move ? { from: move.from, to: move.to } : null)
    setOverlayClosed(false)
    if (autoFlip) setOrientation(game.turn() === "w" ? "white" : "black")
  }

  function handleMove({ from, to, promotion }) {
    let move
    try {
      move = game.move({ from, to, promotion }) // chess.js refuse tout coup illégal
    } catch {
      return false
    }
    const after = getGameStatus(game)
    if (after.over) sounds.end()
    else if (after.check) sounds.check()
    else if (move.captured) sounds.capture()
    else sounds.move()
    sync(move)
    return true
  }

  function newGame() {
    game.reset()
    sync(null)
    if (autoFlip) setOrientation("white")
  }

  function undo() {
    if (!game.undo()) return
    const prev = game.history({ verbose: true }).at(-1)
    sync(prev)
  }

  const color = (c) => t(`color.${c}`)
  let statusText
  if (status.over) {
    statusText = t(`end.${status.reason}.title`)
  } else {
    statusText = t(status.check ? "status.check" : "status.turn", { color: color(status.turn) })
  }

  return (
    <main className="game-layout">
      <div className="board-column">
        <div className={`status ${status.check ? "is-check" : ""} ${status.over ? "is-over" : ""}`}>
          <span className={`turn-dot ${status.over ? "" : status.turn}`} />
          {statusText}
        </div>

        <div className="board-wrap">
          <GameBoard
            fen={fen}
            orientation={orientation}
            lastMove={lastMove}
            movableColor={status.over ? "none" : "both"}
            onMove={handleMove}
          />
          {status.over && !overlayClosed && (
            <div className="board-overlay">
              <div className="panel">
                <p className="panel-title big">{t(`end.${status.reason}.title`)}</p>
                <p>{t(`end.${status.reason}.text`, { color: status.winner ? color(status.winner) : "" })}</p>
                <div className="panel-actions">
                  <button className="btn primary" onClick={newGame}>{t("btn.newGame")}</button>
                  <button className="btn ghost" onClick={() => setOverlayClosed(true)}>{t("btn.close")}</button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="controls">
          <button className="btn" onClick={newGame}>{t("btn.newGame")}</button>
          <button className="btn" onClick={undo} disabled={game.history().length === 0}>{t("btn.undo")}</button>
          <button className="btn" onClick={() => setOrientation((o) => (o === "white" ? "black" : "white"))}>
            {t("btn.flip")}
          </button>
          <label className="toggle">
            <input
              type="checkbox"
              checked={autoFlip}
              onChange={(e) => {
                setAutoFlip(e.target.checked)
                if (e.target.checked) setOrientation(game.turn() === "w" ? "white" : "black")
              }}
            />
            {t("btn.autoFlip")}
          </label>
        </div>
      </div>

      <MoveList history={game.history()} />
    </main>
  )
}
