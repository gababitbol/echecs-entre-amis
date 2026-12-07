import { useEffect, useMemo, useRef, useState } from "react"
import { Chess } from "chess.js"
import GameBoard from "./GameBoard.jsx"
import Sheet from "../ui/Sheet.jsx"
import MenuIcon from "./Icons.jsx"
import Chat from "./Chat.jsx"
import { socket, getPlayerToken, connectSocket } from "../net.js"
import { navigate } from "../router.jsx"
import { sounds, isMuted, setMuted } from "../sounds.js"
import { toFrench } from "../notation.js"
import { t } from "../i18n/index.js"
import OptionsSalle from "./OptionsSalle.jsx"
import Paywall from "./Paywall.jsx"
import { useSalleFou } from "../fou/useSalleFou.js"
import { dire, direTexte } from "../fou/fou.js"
import { jokersDuJour, utiliserJoker, carteDuPiege, marquerAide } from "../jokers.js"
import { bestMove } from "../engine.js"
import FouImg from "../fou/FouImg.jsx"
import { enregistrerPartie } from "../historique.js"

// Partie en ligne, en plein écran (comme une appli d'échecs) :
// coups en haut, ton ami, l'échiquier, toi, puis la barre Options / Tchat / ◀ / ▶.
// Le serveur décide de tout ; la salle est retrouvée par sa clé secrète.
export default function RoomGame({ roomKey }) {
  const [state, setState] = useState(null)
  const [receivedAt, setReceivedAt] = useState(0)
  const [optimistic, setOptimistic] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [connected, setConnected] = useState(socket.connected)
  const [messages, setMessages] = useState([])
  const [unread, setUnread] = useState(0)
  const [sheet, setSheet] = useState(null) // "options" | "chat" | "resign" | null
  const [flipped, setFlipped] = useState(false)
  const [muted, setMutedState] = useState(isMuted())
  const [view, setView] = useState(null) // index du coup regardé (null = en direct)
  const [endClosed, setEndClosed] = useState(false)
  const prev = useRef({ historyLen: null, game: null, status: null })
  const noticeTimer = useRef(null)
  const jokerEnCours = useRef(null)
  const sheetRef = useRef(sheet)
  sheetRef.current = sheet

  function flash(text, ms = 2200) {
    clearTimeout(noticeTimer.current)
    setNotice(text)
    noticeTimer.current = setTimeout(() => setNotice(null), ms)
  }

  useEffect(() => {
    connectSocket()
    const join = () => socket.emit("room:join", { key: roomKey, playerToken: getPlayerToken() })
    const onState = (s) => {
      setOptimistic(null)
      setError(null)
      const p = prev.current
      if (p.game !== null && s.gameNumber !== p.game) {
        setEndClosed(false)
        setView(null)
      } else if (p.historyLen !== null && s.history.length > p.historyLen) {
        playSoundFor(s)
        setView(null)
        if (s.status === "playing" && /\+$/.test(s.history.at(-1) ?? "")) flash("Échec !", 1400)
      }
      if (s.status === "over" && p.status && p.status !== "over") {
        // (les spectateurs ne comptent pas)
        sounds.end()
        const w = s.result?.winner
        if (s.you === "w" || s.you === "b") enregistrerPartie({ id: `ami-${roomKey}-${s.gameNumber}`, mode: "ami", adversaire: "Un ami", coups: s.history.length,
          resultat: !w ? "nul" : w === s.you ? "victoire" : "defaite" })
      }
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
      join()
    }
    const onDisconnect = () => setConnected(false)
    const onRematch = () => flash("Nouvelle partie : les couleurs sont inversées.")
    const onChatHistory = (list) => setMessages(list)
    const onChat = (msg) => {
      setMessages((m) => [...m.slice(-49), msg])
      if (sheetRef.current !== "chat") setUnread((n) => n + 1)
    }
    socket.on("connect", onConnect)
    socket.on("disconnect", onDisconnect)
    socket.on("room:state", onState)
    socket.on("move:rejected", onRejected)
    socket.on("action:rejected", onRejected)
    socket.on("room:error", onError)
    socket.on("rematch:start", onRematch)
    socket.on("chat:history", onChatHistory)
    socket.on("chat", onChat)
    // déjà connecté avant l'affichage (ex. : lien ouvert pendant que le site se chargeait) : sinon on resterait « déconnecté »
    if (socket.connected) { setConnected(true); join() }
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
  }, [roomKey])

  // Fou commentateur et jokers : seulement si les DEUX joueurs les ont cochés
  const fouActif = !!state?.options?.fou?.actif
  const jokersActifs = !!state?.options?.jokers?.actif && (state?.you === "w" || state?.you === "b")
  const { chance } = useSalleFou({ moves: state?.history, me: state?.you, fou: fouActif, jokers: jokersActifs, over: state?.status === "over", partieId: state?.gameNumber })
  const [joker, setJoker] = useState(null) // { fen, niveau 1-3, from, to }
  const [, setJ] = useState(0)
  useEffect(() => { const on = () => setJ((x) => x + 1); addEventListener("jokers:change", on); return () => removeEventListener("jokers:change", on) }, [])

  // Positions après chaque coup, pour revoir la partie avec ◀ ▶
  const positions = useMemo(() => {
    if (!state) return []
    const c = new Chess()
    return state.history.map((san) => {
      const m = c.move(san)
      return { fen: c.fen(), lastMove: { from: m.from, to: m.to } }
    })
  }, [state?.history?.join(" ")])

  if (error) {
    return (
      <main className="page tab-page">
        <h1 className="page-title">Partie introuvable</h1>
        <p className="error">{error}</p>
        <button className="btn primary wide" onClick={() => navigate("/jouer")}>Retour à Jouer</button>
      </main>
    )
  }
  if (!state) {
    return (
      <main className="game-screen game-loading" aria-busy="true">
        <div className="game-loading-board" aria-hidden="true" />
        <p className="muted center" role="status">{connected ? "Connexion à la partie…" : "Le serveur se réveille…"}</p>
      </main>
    )
  }

  const me = state.you
  const opp = me === "w" ? "b" : "w"
  if (state.status === "waiting") return <WaitingRoom state={state} me={me} connected={connected} />

  const playing = state.status === "playing"
  const over = state.status === "over"
  const n = state.history.length
  const live = view === null || view >= n - 1
  const shown = live ? null : view < 0 ? { fen: new Chess().fen(), lastMove: null } : positions[view]
  const fen = shown ? shown.fen : optimistic?.fen ?? state.fen
  const lastMove = shown ? shown.lastMove : optimistic?.lastMove ?? state.lastMove
  const canMove = live && playing && state.turn === me && !optimistic && connected
  const bottomColor = flipped ? opp : me
  const topColor = flipped ? me : opp
  const label = (c) => (c === me ? "Toi" : "Ton ami")

  function handleMove({ from, to, promotion }) {
    const local = new Chess(state.fen)
    try {
      local.move({ from, to, promotion })
    } catch {
      return false
    }
    setOptimistic({ fen: local.fen(), lastMove: { from, to } })
    setJoker(null)
    socket.emit("move", { from, to, promotion })
    return true
  }

  // Joker : 3 niveaux d'aide, un par toucher (1 joker = l'aide complète sur cette position)
  const jokerVu = jokersActifs && live && joker?.fen === state.fen ? joker : null
  const jd = jokersDuJour()
  const brille = jokersActifs && canMove && chance?.fen === state.fen && !!chance.carte && !jokerVu
  async function jouerJoker() {
    if (!canMove) return
    const fenJ = state.fen
    if (joker?.fen === fenJ) { if (joker.niveau < 3) setJoker({ ...joker, niveau: joker.niveau + 1 }); return }
    if (jokerEnCours.current === fenJ) return // 2e appui pendant que Stockfish cherche : pas de 2e joker
    if (!utiliserJoker()) { dire("jokers"); setSheet("jokers"); return }
    jokerEnCours.current = fenJ
    const carte = chance?.fen === fenJ ? chance.carte : carteDuPiege(fenJ, me)
    let uci
    try { uci = (chance?.fen === fenJ && chance.best) || (await bestMove(fenJ, { skill: 20, depth: 12 })) } finally { jokerEnCours.current = null }
    if (carte) marquerAide(carte.id)
    direTexte(carte ? `Psst… ça me rappelle ta carte « ${carte.nom} ».` : "Psst… il y a un coup à trouver ici. Regarde bien.")
    setJoker({ fen: fenJ, niveau: 1, from: uci.slice(0, 2), to: uci.slice(2, 4) })
  }

  const current = live ? n - 1 : view
  const step = (d) => setView(Math.max(-1, Math.min(n - 1, current + d)))

  let endTitle = null
  let endText = null
  if (over) {
    const { winner, reason } = state.result
    endTitle = winner ? (winner === me ? "Tu as gagné ! 🎉" : "Tu as perdu") : "Partie nulle"
    endText = t(`end.${reason}.title`)
  }

  return (
    <main className="game-screen">
      <MovesStrip history={state.history} current={current} onPick={(i) => setView(i)} />

      <PlayerRow label={label(topColor)} color={topColor} seat={state.players[topColor]} state={state}
        receivedAt={receivedAt} turn={playing && state.turn === topColor} isMe={topColor === me} />

      <div className="game-board">
        <GameBoard
          fen={fen}
          orientation={bottomColor === "b" ? "black" : "white"}
          lastMove={lastMove}
          movableColor={canMove ? me : "none"}
          onMove={handleMove}
          arrows={jokerVu?.niveau >= 3 ? [{ from: jokerVu.from, to: jokerVu.to, color: "--arrow-hint" }] : null}
          highlights={jokerVu?.niveau >= 2 ? { [jokerVu.from]: "good" } : null}
        />
        {notice && <div className="game-toast">{notice}</div>}
        {!live && (
          <button className="back-live" onClick={() => setView(null)}>Revenir à la partie ▶▶</button>
        )}
      </div>

      <PlayerRow label={label(bottomColor)} color={bottomColor} seat={state.players[bottomColor]} state={state}
        receivedAt={receivedAt} turn={playing && state.turn === bottomColor} isMe={bottomColor === me} />

      <div className="game-notes">
        {!connected && <div className="game-banner warn">Connexion perdue, reconnexion…</div>}
        <OptionsSalle state={state} me={me} compact />
        {jokersActifs && playing && (
          <div className="salle-joker">
            <button className={`btn joker-btn ${brille ? "glow" : ""}`} onClick={jouerJoker} disabled={!canMove}
              aria-label={`Joker, ${jd.restants === Infinity ? "illimités" : `${jd.restants} restant${jd.restants > 1 ? "s" : ""} aujourd'hui`}${brille ? ", une de tes cartes peut servir ici" : ""}`}>
              ✨ Joker{jd.restants !== Infinity && <b className="joker-n">{jd.restants}</b>}
            </button>
          </div>
        )}
        {playing && state.clocks && !state.clocks.running && (
          <p className="game-hint">Les blancs jouent le premier coup : l'horloge démarre à ce moment-là.</p>
        )}
        {playing && <AwayBanner seat={state.players[opp]} abandonMs={state.abandonMs} receivedAt={receivedAt} />}
        {playing && state.drawOffer === opp && (
          <div className="game-banner">
            <span>Ton ami propose la nulle.</span>
            <button className="btn primary small" onClick={() => socket.emit("draw:accept")}>Accepter</button>
            <button className="btn small" onClick={() => socket.emit("draw:decline")}>Refuser</button>
          </div>
        )}
        {over && endClosed && (
          <div className="game-banner">
            <span>{endTitle}</span>
            <RematchButton state={state} me={me} opp={opp} />
          </div>
        )}
      </div>

      <nav className="game-bar">
        <button onClick={() => setSheet("options")}><Icon name="menu" /><span>Options</span></button>
        <button onClick={() => { setSheet("chat"); setUnread(0) }}>
          <Icon name="chat" /><span>Tchat</span>{unread > 0 && <i className="dot-badge">{unread}</i>}
        </button>
        <button onClick={() => step(-1)} disabled={current < 0}><Icon name="prev" /><span>Précédent</span></button>
        <button onClick={() => (current + 1 >= n - 1 ? setView(null) : step(1))} disabled={live}><Icon name="next" /><span>Suivant</span></button>
      </nav>

      {sheet === "options" && (
        <Sheet onClose={() => setSheet(null)}>
          {playing && (
            <button className="sheet-item" disabled={state.drawOffer === me} onClick={() => { socket.emit("draw:offer"); setSheet(null); flash("Nulle proposée à ton ami.") }}>
              <span aria-hidden="true"><MenuIcon name="handshake" size={22} /></span>{state.drawOffer === me ? "Nulle déjà proposée" : "Proposer la nulle"}
            </button>
          )}
          {playing && (
            <button className="sheet-item danger" onClick={() => setSheet("resign")}><span aria-hidden="true"><MenuIcon name="flag" size={22} /></span>Abandonner</button>
          )}
          <ShareItem roomKey={roomKey} onDone={() => { setSheet(null); flash("Lien copié") }} />
          <button className="sheet-item" onClick={() => { setFlipped((f) => !f); setSheet(null) }}><span aria-hidden="true"><MenuIcon name="rotate" size={22} /></span>Tourner l'échiquier</button>
          <button className="sheet-item" onClick={() => { setMuted(!muted); setMutedState(!muted); setSheet(null) }}>
            <span aria-hidden="true"><MenuIcon name={muted ? "sound" : "muted"} size={22} /></span>{muted ? "Activer les sons" : "Couper les sons"}
          </button>
          <button className="sheet-item" onClick={() => navigate("/jouer")}><span aria-hidden="true"><MenuIcon name="exit" size={22} /></span>Quitter la partie</button>
        </Sheet>
      )}
      {sheet === "jokers" && (
        <Sheet onClose={() => setSheet(null)}>
          <Paywall compact fonctionnalite="jokersParJour" contexte={{ nombre: jd.used }} onLater={() => setSheet(null)} laterLabel="Je me débrouille" />
        </Sheet>
      )}
      {sheet === "resign" && (
        <Sheet onClose={() => setSheet(null)}>
          <p className="sheet-title">Abandonner la partie ?</p>
          <button className="sheet-item danger" onClick={() => { socket.emit("resign"); setSheet(null) }}><span aria-hidden="true"><MenuIcon name="flag" size={22} /></span>Oui, j'abandonne</button>
          <button className="sheet-item" onClick={() => setSheet(null)}><span aria-hidden="true"><MenuIcon name="undo" size={22} /></span>Non, je continue</button>
        </Sheet>
      )}
      {sheet === "chat" && (
        <Sheet onClose={() => setSheet(null)}>
          <Chat messages={messages} me={state.youId} players={state.players} onSend={(text) => socket.emit("chat", { text })} />
        </Sheet>
      )}

      {over && !endClosed && (
        <div className="end-card-wrap">
          <div className="end-card">
            <p className="end-title">{endTitle}</p>
            <p className="end-text">{endText}</p>
            <RematchButton state={state} me={me} opp={opp} big />
            <button className="btn wide" onClick={() => navigate("/jouer")}>Nouvelle partie</button>
            <button className="btn ghost wide" onClick={() => setEndClosed(true)}>Voir l'échiquier</button>
          </div>
        </div>
      )}
    </main>
  )
}

function RematchButton({ state, me, opp, big }) {
  const asked = state.rematch[me]
  const offered = state.rematch[opp] && !asked
  return (
    <button className={`btn primary ${big ? "wide" : "small"}`} onClick={() => socket.emit("rematch:offer")} disabled={asked}>
      {asked ? "Revanche demandée…" : offered ? "Ton ami veut la revanche : accepter" : "Revanche"}
    </button>
  )
}

function ShareItem({ roomKey, onDone }) {
  async function share() {
    const url = `${location.origin}/partie/${roomKey}`
    try {
      if (navigator.share) await navigator.share({ title: "Partie d'échecs", url })
      else {
        await navigator.clipboard.writeText(url)
        onDone()
      }
    } catch {
      // annulé
    }
  }
  return <button className="sheet-item" onClick={share}><span aria-hidden="true"><MenuIcon name="share" size={22} /></span>Partager la partie</button>
}

// La fenêtre du bas commune (glisser vers le bas, Échap, focus piégé).
export { default as Sheet } from "../ui/Sheet.jsx"

// Les coups en haut, sur une ligne qui défile : « 1. e4 e5 2. Dh5 … »
export function MovesStrip({ history, current, onPick }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current?.querySelector(".mv.on")?.scrollIntoView({ inline: "nearest", block: "nearest" })
  }, [current, history.length])
  return (
    <div className="moves-strip" ref={ref}>
      {history.length === 0 && <span className="mv-empty">Les blancs commencent</span>}
      {history.map((san, i) => (
        <span key={i} className="mv-pair">
          {i % 2 === 0 && <span className="mv-num">{i / 2 + 1}.</span>}
          <button className={`mv ${i === current ? "on" : ""}`} onClick={() => onPick(i)}>{toFrench(san)}</button>
        </span>
      ))}
    </div>
  )
}

function useNow(active, every = 100) {
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setNow(performance.now()), every)
    return () => clearInterval(id)
  }, [active, every])
  return active ? now : performance.now()
}

function PlayerRow({ label, color, seat, state, receivedAt, turn, isMe }) {
  const online = seat?.taken && seat.connected
  return (
    <div className="player-row">
      <span className={`avatar ${color}`} aria-hidden="true">{color === "w" ? "♔" : "♚"}</span>
      <span className="player-info">
        <strong>{label}</strong>
        <small className={turn && isMe ? "your-turn" : ""}>
          {turn && isMe ? "À toi de jouer" : online ? "en ligne" : "déconnecté"}
        </small>
      </span>
      {state.clocks ? <Clock clocks={state.clocks} color={color} receivedAt={receivedAt} /> : <span className="clock-box">—</span>}
    </div>
  )
}

function Clock({ clocks, color, receivedAt }) {
  const running = clocks.running === color
  const now = useNow(running)
  const ms = Math.max(0, clocks[color] - (running ? now - receivedAt : 0))
  return (
    <span className={`clock-box ${running ? "on" : ""} ${ms < 20_000 ? "low" : ""}`}>
      {running && <Icon name="clock" />}
      {formatClock(ms)}
    </span>
  )
}

function AwayBanner({ seat, abandonMs, receivedAt }) {
  const away = seat?.awayFor != null
  const now = useNow(away, 500)
  if (!away) return null
  const awayMs = seat.awayFor + (now - receivedAt)
  const canClaim = awayMs >= abandonMs
  return (
    <div className="game-banner warn">
      <span>{canClaim ? "Ton ami est parti depuis plus d'une minute." : `Ton ami est déconnecté (${Math.floor(awayMs / 1000)} s)…`}</span>
      {canClaim && <button className="btn primary small" onClick={() => socket.emit("claim:victory")}>Réclamer la victoire</button>}
    </div>
  )
}

// Salle créée, l'ami n'est pas encore là : le code en très gros et de quoi le lui envoyer.
function WaitingRoom({ state, me, connected }) {
  const [copied, setCopied] = useState(false)
  const url = `${location.origin}/partie/${state.key}`
  const message = `On fait une partie d'échecs ? Clique ici pour me rejoindre : ${url}`

  function copyCode() {
    navigator.clipboard?.writeText(state.code).then(
      () => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1800)
      },
      () => prompt("Copie ce code :", state.code)
    )
  }

  return (
    <main className="page tab-page waiting-room">
      {!connected && <div className="game-banner warn">Connexion perdue, reconnexion…</div>}
      <h1 className="page-title">Ta salle est prête</h1>
      <p className="page-sub">Envoie le lien à ton ami, ou donne-lui ce code :</p>
      <p className="big-code" aria-label={`Code ${state.code.split("").join(" ")}`}>
        {state.code.split("").map((d, i) => <span key={i}>{d}</span>)}
      </p>
      <a className="btn whatsapp wide" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener">
        <Icon name="whatsapp" /> Envoyer sur WhatsApp
      </a>
      <button className="btn wide copy-code" onClick={copyCode}>{copied ? "✓ Code copié" : "Copier le code"}</button>
      <OptionsSalle state={state} me={me} />
      <div className="waiting-fou">
        <FouImg humeur="endormi" size={64} />
        <span>En attente de ton ami<span className="dots"><i>.</i><i>.</i><i>.</i></span></span>
      </div>
      <p className="game-hint center">
        {state.clock ? `${state.clock.initial / 60000} min${state.clock.increment ? ` + ${state.clock.increment / 1000} s` : ""}` : "Sans horloge"} · Tu joues les {me === "w" ? "blancs" : "noirs"}
      </p>
      <button className="btn ghost wide" onClick={() => navigate("/jouer")}>Annuler</button>
    </main>
  )
}

function Icon({ name }) {
  const p = {
    menu: "M4 6h16M4 12h16M4 18h16",
    chat: "M4 5h16v11H8l-4 4z",
    prev: "M15 5l-7 7 7 7",
    next: "M9 5l7 7-7 7",
    clock: "M12 7v5l3 2M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18z",
  }[name]
  if (name === "whatsapp") {
    return (
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4a.5.5 0 0 0 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.7-1.2 2.2 2.2 0 0 0 .2-1.2c-.1-.1-.3-.2-.5-.3Z"/></svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={p} /></svg>
  )
}

function formatClock(ms) {
  if (ms < 10_000) return (Math.floor(ms / 100) / 10).toFixed(1)
  const total = Math.ceil(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`
}

function playSoundFor(s) {
  if (s.status === "over") return
  const last = s.history.at(-1) ?? ""
  if (last.includes("+") || last.includes("#")) sounds.check()
  else if (last.includes("x")) sounds.capture()
  else sounds.move()
}
