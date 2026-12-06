import { useEffect, useRef, useState } from "react"
import { Chess } from "chess.js"
import GameBoard from "./GameBoard.jsx"
import MoveList from "./MoveList.jsx"
import Chat from "./Chat.jsx"
import { socket, getPlayerToken, connectSocket } from "../net.js"
import { Link } from "../router.jsx"
import { sounds } from "../sounds.js"
import { t } from "../i18n/index.js"

// Partie en ligne. Le serveur décide de tout : ce composant affiche
// l'état reçu (room:state) et propose des actions (move, resign, draw…).
export default function RoomGame({ code }) {
  const [state, setState] = useState(null) // dernier état officiel du serveur
  const [receivedAt, setReceivedAt] = useState(0) // heure locale de réception de cet état
  const [optimistic, setOptimistic] = useState(null) // { fen, lastMove } en attendant la réponse
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [copied, setCopied] = useState(false)
  const [overlayClosed, setOverlayClosed] = useState(false)
  const [confirmResign, setConfirmResign] = useState(false)
  const [connected, setConnected] = useState(socket.connected)
  const [messages, setMessages] = useState([])
  const prev = useRef({ historyLen: null, game: null })
  const noticeTimer = useRef(null)

  function flash(text) {
    clearTimeout(noticeTimer.current)
    setNotice(text)
    noticeTimer.current = setTimeout(() => setNotice(null), 2800)
  }

  useEffect(() => {
    connectSocket()
    const join = () => socket.emit("room:join", { code, playerToken: getPlayerToken() })

    const onState = (s) => {
      setOptimistic(null)
      setError(null)
      const p = prev.current
      if (p.game !== null && s.gameNumber !== p.game) {
        // revanche : nouvelle partie
        setOverlayClosed(false)
        setConfirmResign(false)
      } else if (p.historyLen !== null && s.history.length > p.historyLen) {
        playSoundFor(s) // son seulement quand un nouveau coup arrive
      }
      if (s.status === "over" && p.status && p.status !== "over") sounds.end()
      prev.current = { historyLen: s.history.length, game: s.gameNumber, status: s.status }
      setReceivedAt(performance.now())
      setState(s)
    }
    const onRejected = ({ reason }) => {
      setOptimistic(null)
      flash(reason)
    }
    const onError = ({ reason }) => setError(reason)
    const onConnect = () => {
      setConnected(true)
      join() // reconnexion réseau → on revient dans la salle
    }
    const onDisconnect = () => setConnected(false)
    const onRematch = () => flash(t("room.rematchStarted"))
    const onChatHistory = (list) => setMessages(list)
    const onChat = (msg) => setMessages((m) => [...m.slice(-49), msg])

    socket.on("connect", onConnect)
    socket.on("disconnect", onDisconnect)
    socket.on("room:state", onState)
    socket.on("move:rejected", onRejected)
    socket.on("action:rejected", onRejected)
    socket.on("room:error", onError)
    socket.on("rematch:start", onRematch)
    socket.on("chat:history", onChatHistory)
    socket.on("chat", onChat)
    if (socket.connected) join()

    return () => {
      socket.emit("room:leave")
      socket.off("connect", onConnect)
      socket.off("disconnect", onDisconnect)
      socket.off("room:state", onState)
      socket.off("move:rejected", onRejected)
      socket.off("action:rejected", onRejected)
      socket.off("room:error", onError)
      socket.off("rematch:start", onRematch)
      socket.off("chat:history", onChatHistory)
      socket.off("chat", onChat)
      clearTimeout(noticeTimer.current)
    }
  }, [code])

  if (error) {
    return (
      <main className="page form-page">
        <h1>{t("room.title", { code })}</h1>
        <p className="error">{error}</p>
        <Link to="/rejoindre" className="btn wide">{t("room.tryAnother")}</Link>
      </main>
    )
  }
  if (!state) {
    return (
      <main className="page">
        <p className="muted center">{connected ? t("room.loading") : t("room.reconnecting")}</p>
      </main>
    )
  }

  const me = state.you // "w" | "b" | "spectator"
  const isPlayer = me === "w" || me === "b"
  const opp = me === "w" ? "b" : "w"
  const top = isPlayer ? opp : "b"
  const bottom = isPlayer ? me : "w"
  const fen = optimistic?.fen ?? state.fen
  const lastMove = optimistic?.lastMove ?? state.lastMove
  const playing = state.status === "playing"
  const over = state.status === "over"
  const canMove = isPlayer && playing && state.turn === me && !optimistic && connected
  const color = (c) => t(`color.${c}`)

  function handleMove({ from, to, promotion }) {
    // Vérification locale pour afficher le coup tout de suite ;
    // le serveur refera la vérification (lui seul fait foi).
    const local = new Chess(state.fen)
    try {
      local.move({ from, to, promotion })
    } catch {
      return false
    }
    setOptimistic({ fen: local.fen(), lastMove: { from, to } })
    socket.emit("move", { from, to, promotion })
    return true
  }

  function copyLink() {
    const url = `${location.origin}/salle/${code}`
    navigator.clipboard?.writeText(url).then(
      () => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1800)
      },
      () => prompt(t("room.copyManual"), url)
    )
  }

  // Ligne d'état
  let statusText
  if (state.status === "waiting") statusText = t("room.waiting")
  else if (over) statusText = t(`end.${state.result.reason}.title`)
  else if (!isPlayer) statusText = t("status.turn", { color: color(state.turn) })
  else statusText = state.turn === me ? t("room.yourTurn") : t("room.theirTurn")
  const inCheck = playing && new Chess(state.fen).inCheck()

  let endText = null
  if (over) {
    const { winner, reason } = state.result
    if (isPlayer && winner) endText = winner === me ? t("room.youWin") : t("room.youLose")
    else if (isPlayer) endText = t(`end.${reason}.text`)
    else endText = t(`end.${reason}.text`, { color: winner ? color(winner) : "" })
  }

  const rematchButton = isPlayer && over && (
    <button className="btn primary" onClick={() => socket.emit("rematch:offer")} disabled={state.rematch[me]}>
      {state.rematch[me] ? t("room.rematchSent") : t("room.rematch")}
    </button>
  )

  return (
    <main className="game-layout">
      <div className="board-column room">
        {!connected && <div className="banner warn">{t("room.reconnecting")}</div>}

        {state.status === "waiting" && isPlayer && (
          <div className="invite">
            <p className="label">{t("room.shareCode")}</p>
            <p className="room-code">{code}</p>
            <button className="btn primary" onClick={copyLink}>
              {copied ? t("room.copied") : t("room.copyLink")}
            </button>
            <p className="hint small">
              {state.clock ? formatControl(state.clock) : t("room.noClock")} · {t("room.you")} : {color(me)}
            </p>
          </div>
        )}

        <PlayerBar
          label={isPlayer ? t("room.opponent") : color("b")}
          seat={state.players[top]}
          pieceColor={top}
          state={state}
          receivedAt={receivedAt}
        />

        <div className="board-wrap">
          <GameBoard
            fen={fen}
            orientation={me === "b" ? "black" : "white"}
            lastMove={lastMove}
            movableColor={canMove ? me : "none"}
            onMove={handleMove}
          />
          {notice && <div className="toast">{notice}</div>}
          {over && !overlayClosed && (
            <div className="board-overlay">
              <div className="panel">
                <p className="panel-title big">{t(`end.${state.result.reason}.title`)}</p>
                <p>{endText}</p>
                {isPlayer && state.rematch[opp] && !state.rematch[me] && (
                  <p className="accent">{t("room.rematchOffered")}</p>
                )}
                <div className="panel-actions">
                  {rematchButton}
                  <Link to="/" className="btn">{t("room.home")}</Link>
                  <button className="btn ghost" onClick={() => setOverlayClosed(true)}>{t("btn.close")}</button>
                </div>
              </div>
            </div>
          )}
        </div>

        <PlayerBar
          label={isPlayer ? t("room.you") : color("w")}
          seat={state.players[bottom]}
          pieceColor={bottom}
          state={state}
          receivedAt={receivedAt}
        />

        {isPlayer && playing && (
          <AwayBanner seat={state.players[opp]} abandonMs={state.abandonMs} receivedAt={receivedAt} />
        )}

        {isPlayer && playing && state.drawOffer === opp && (
          <div className="banner">
            <span>{t("room.drawOffered")}</span>
            <div className="banner-actions">
              <button className="btn primary small" onClick={() => socket.emit("draw:accept")}>{t("room.accept")}</button>
              <button className="btn small" onClick={() => socket.emit("draw:decline")}>{t("room.decline")}</button>
            </div>
          </div>
        )}

        <div className={`status ${inCheck ? "is-check" : ""} ${over ? "is-over" : ""}`}>
          {statusText}
          {inCheck && <span className="badge danger">{t("room.check")}</span>}
          {!isPlayer && <span className="badge">{t("room.spectator")}</span>}
          <span className="room-tag">#{code}</span>
        </div>

        {isPlayer && playing && (
          <div className="controls">
            {confirmResign ? (
              <>
                <span className="muted">{t("room.resignConfirm")}</span>
                <button className="btn danger" onClick={() => { setConfirmResign(false); socket.emit("resign") }}>
                  {t("room.yes")}
                </button>
                <button className="btn" onClick={() => setConfirmResign(false)}>{t("room.no")}</button>
              </>
            ) : (
              <>
                <button className="btn" onClick={() => socket.emit("draw:offer")} disabled={state.drawOffer === me}>
                  {state.drawOffer === me ? t("room.drawSent") : `½ ${t("room.offerDraw")}`}
                </button>
                <button className="btn" onClick={() => setConfirmResign(true)}>⚑ {t("room.resign")}</button>
              </>
            )}
          </div>
        )}

        {over && overlayClosed && isPlayer && (
          <div className="controls">
            {rematchButton}
            {state.rematch[opp] && !state.rematch[me] && <span className="accent">{t("room.rematchOffered")}</span>}
          </div>
        )}
      </div>

      <div className="side-column">
        <MoveList history={state.history} />
        <Chat messages={messages} me={state.youId} players={state.players} onSend={(text) => socket.emit("chat", { text })} />
      </div>
    </main>
  )
}

// Fait défiler l'affichage localement entre deux messages du serveur
function useNow(active, every = 100) {
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setNow(performance.now()), every)
    return () => clearInterval(id)
  }, [active, every])
  return active ? now : performance.now()
}

function PlayerBar({ label, seat, pieceColor, state, receivedAt }) {
  let presence = "room.empty"
  if (seat?.taken) presence = seat.connected ? "room.online" : "room.offline"
  return (
    <div className="player-bar">
      <span className={`turn-dot ${pieceColor}`} />
      <span className="player-name">{label}</span>
      <span className={`presence ${seat?.taken && seat.connected ? "on" : ""}`}>{t(presence)}</span>
      {state.clocks && <Clock clocks={state.clocks} color={pieceColor} receivedAt={receivedAt} />}
    </div>
  )
}

function Clock({ clocks, color, receivedAt }) {
  const running = clocks.running === color
  const now = useNow(running)
  const ms = Math.max(0, clocks[color] - (running ? now - receivedAt : 0))
  return (
    <span className={`clock ${running ? "running" : ""} ${ms < 20_000 ? "low" : ""}`}>{formatClock(ms)}</span>
  )
}

function AwayBanner({ seat, abandonMs, receivedAt }) {
  const away = seat?.awayFor != null
  const now = useNow(away, 500)
  if (!away) return null
  const awayMs = seat.awayFor + (now - receivedAt)
  const canClaim = awayMs >= abandonMs
  return (
    <div className="banner warn">
      <span>{canClaim ? t("room.awayLong") : t("room.away", { seconds: Math.floor(awayMs / 1000) })}</span>
      {canClaim && (
        <button className="btn primary small" onClick={() => socket.emit("claim:victory")}>{t("room.claim")}</button>
      )}
    </div>
  )
}

function formatClock(ms) {
  if (ms < 10_000) return (Math.floor(ms / 100) / 10).toFixed(1)
  const total = Math.ceil(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`
}

function formatControl({ initial, increment }) {
  return `${initial / 60000}+${increment / 1000}`
}

function playSoundFor(s) {
  if (s.status === "over") return
  const last = s.history.at(-1) ?? ""
  if (last.includes("+") || last.includes("#")) sounds.check()
  else if (last.includes("x")) sounds.capture()
  else sounds.move()
}
