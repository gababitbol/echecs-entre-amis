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

  if (state.status === "waiting" && isPlayer) {
    return <WaitingRoom code={code} state={state} me={me} connected={connected} />
  }

  return (
    <main className="game-layout">
      <div className="board-column room">
        {!connected && <div className="banner warn">{t("room.reconnecting")}</div>}

        <PlayerBar
          label={isPlayer ? "Ton ami" : color("b")}
          seat={state.players[top]}
          pieceColor={top}
          state={state}
          receivedAt={receivedAt}
          active={playing && state.turn === top}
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
                  <Link to="/jouer" className="btn">Nouvelle salle</Link>
                  <button className="btn ghost" onClick={() => setOverlayClosed(true)}>Voir l'échiquier</button>
                </div>
              </div>
            </div>
          )}
        </div>

        <PlayerBar
          label={isPlayer ? "Toi" : color("w")}
          seat={state.players[bottom]}
          pieceColor={bottom}
          state={state}
          receivedAt={receivedAt}
          active={playing && state.turn === bottom}
        />

        <TurnBanner state={state} me={me} isPlayer={isPlayer} inCheck={inCheck} over={over} endText={endText} statusText={statusText} />
        <LastMove history={state.history} me={me} isPlayer={isPlayer} />

        {playing && state.clocks && !state.clocks.running && (
          <p className="clock-hint">⏱ Les horloges démarrent quand chacun a joué son premier coup.</p>
        )}

        {isPlayer && playing && (
          <AwayBanner seat={state.players[opp]} abandonMs={state.abandonMs} receivedAt={receivedAt} />
        )}

        {isPlayer && playing && state.drawOffer === opp && (
          <div className="banner">
            <span>Ton ami propose la nulle.</span>
            <div className="banner-actions">
              <button className="btn primary small" onClick={() => socket.emit("draw:accept")}>{t("room.accept")}</button>
              <button className="btn small" onClick={() => socket.emit("draw:decline")}>{t("room.decline")}</button>
            </div>
          </div>
        )}

        {over && overlayClosed && isPlayer && (
          <div className="controls">
            {rematchButton}
            {state.rematch[opp] && !state.rematch[me] && <span className="accent">Ton ami veut une revanche !</span>}
          </div>
        )}

        {isPlayer && playing && (
          <div className="game-actions">
            {confirmResign ? (
              <>
                <span>Vraiment abandonner la partie ?</span>
                <button className="btn danger small" onClick={() => { setConfirmResign(false); socket.emit("resign") }}>Oui, j'abandonne</button>
                <button className="btn small" onClick={() => setConfirmResign(false)}>Non</button>
              </>
            ) : (
              <>
                <button className="link-btn" onClick={() => socket.emit("draw:offer")} disabled={state.drawOffer === me}>
                  {state.drawOffer === me ? "Nulle proposée…" : "½ Proposer nulle"}
                </button>
                <span className="sep">·</span>
                <button className="link-btn" onClick={() => setConfirmResign(true)}>⚑ Abandonner</button>
                <span className="sep">·</span>
                <span className="room-tag">Salle {code}</span>
              </>
            )}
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

function PlayerBar({ label, seat, pieceColor, state, receivedAt, active }) {
  let presence = "room.empty"
  if (seat?.taken) presence = seat.connected ? "room.online" : "room.offline"
  return (
    <div className={`player-bar ${active ? "active" : ""}`}>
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

// Salle créée, l'ami n'est pas encore là : le code en très gros et de quoi le lui envoyer.
function WaitingRoom({ code, state, me, connected }) {
  const [copied, setCopied] = useState(false)
  const url = `${location.origin}/salle/${code}`
  const message = `On fait une partie d'échecs ? Clique ici pour me rejoindre : ${url} (code ${code})`

  function copyCode() {
    navigator.clipboard?.writeText(code).then(
      () => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1800)
      },
      () => prompt("Copie ce code :", code)
    )
  }

  return (
    <main className="page tab-page waiting-room">
      {!connected && <div className="banner warn">{t("room.reconnecting")}</div>}
      <h1 className="page-title">Ta salle est prête</h1>
      <p className="page-sub">Envoie ce code à ton ami :</p>
      <p className="big-code" aria-label={`Code ${code.split("").join(" ")}`}>
        {code.split("").map((d, i) => <span key={i}>{d}</span>)}
      </p>
      <a className="btn whatsapp wide" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4a.5.5 0 0 0 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.7-1.2 2.2 2.2 0 0 0 .2-1.2c-.1-.1-.3-.2-.5-.3Z"/></svg>
        Envoyer sur WhatsApp
      </a>
      <button className="btn wide copy-code" onClick={copyCode}>{copied ? "✓ Code copié" : "Copier le code"}</button>

      <div className="waiting-fou">
        <img src="/brand/mark.svg" alt="" width="64" height="64" />
        <span>En attente de ton ami<span className="dots"><i>.</i><i>.</i><i>.</i></span></span>
      </div>
      <p className="hint small center">
        {state.clock ? formatControl(state.clock) : t("room.noClock")} · {t("room.you")} : {t(`color.${me}`)} ·{" "}
        <Link to="/creer">Changer les réglages</Link>
      </p>
    </main>
  )
}

// Gros bandeau : à qui de jouer, échec, fin de partie.
function TurnBanner({ state, me, isPlayer, inCheck, over, endText, statusText }) {
  let kind = "wait"
  let icon = "⏳"
  let title = statusText
  let sub = null
  if (over) {
    kind = "over"
    icon = "🏁"
    title = endText ?? statusText
  } else if (!isPlayer) {
    kind = "wait"
    icon = "👀"
  } else if (state.turn === me) {
    kind = inCheck ? "check" : "mine"
    icon = inCheck ? "⚠️" : "♟️"
    title = inCheck ? "Échec ! Ton roi est attaqué" : "À toi de jouer"
    sub = inCheck ? "Tu dois protéger ton roi : bouge-le, bloque ou prends la pièce qui l'attaque." : "Touche une pièce, puis la case où tu veux l'envoyer."
  } else {
    kind = inCheck ? "check-them" : "wait"
    icon = inCheck ? "🎯" : "⏳"
    title = inCheck ? "Échec ! Tu attaques son roi" : "Ton ami réfléchit…"
  }
  return (
    <div className={`turn-banner ${kind}`} role="status" aria-live="polite">
      <span className="turn-icon" aria-hidden="true">{icon}</span>
      <span>
        <strong>{title}</strong>
        {sub && <small>{sub}</small>}
      </span>
    </div>
  )
}

const PIECE_NAME = { K: "Roi", Q: "Dame", R: "Tour", B: "Fou", N: "Cavalier" }
function sayMove(san) {
  if (san.startsWith("O-O-O")) return "Grand roque"
  if (san.startsWith("O-O")) return "Petit roque"
  const m = san.match(/^([KQRBN])?([a-h])?([1-8])?(x)?([a-h][1-8])(=([QRBN]))?/)
  if (!m) return san
  let s = m[1] ? PIECE_NAME[m[1]] : "Pion"
  s += m[4] ? ` prend en ${m[5]}` : ` en ${m[5]}`
  if (m[7]) s += `, devient ${PIECE_NAME[m[7]].toLowerCase()}`
  return s
}

// « Ton ami a joué : Cavalier en f3 »
function LastMove({ history, me, isPlayer }) {
  if (!history.length) return null
  const san = history[history.length - 1]
  const by = history.length % 2 === 1 ? "w" : "b"
  const who = !isPlayer ? (by === "w" ? "Les blancs ont" : "Les noirs ont") : by === me ? "Tu as" : "Ton ami a"
  return (
    <p className="last-move">
      {who} joué : <strong>{sayMove(san)}</strong>
      {san.includes("#") ? " — échec et mat !" : san.includes("+") ? " — échec !" : ""}
    </p>
  )
}
