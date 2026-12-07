import { useEffect, useMemo, useRef, useState } from "react"
import { Chess } from "chess.js"
import GameBoard from "./GameBoard.jsx"
import Icon from "./Icons.jsx"
import { MovesStrip, Sheet } from "./RoomGame.jsx"
import { navigate } from "../router.jsx"
import { bestMove, warmEngine } from "../engine.js"
import { getGameStatus } from "../gameStatus.js"
import { enregistrerPartie } from "../historique.js"
import { useFouPartie } from "../fou/useFouPartie.js"
import { dire, direTexte } from "../fou/fou.js"
import { jokersDuJour, utiliserJoker, carteDuPiege, carteDuCoup, marquerAide } from "../jokers.js"
import { sounds } from "../sounds.js"
import { markActive } from "../progress.js"
import { peutAcceder } from "../abonnement.js"
import Paywall from "../ui/Paywall.jsx"
import Modal from "../ui/Modal.jsx"
import FouImg from "../fou/FouImg.jsx"
// l'expression du Fou selon son niveau (Endormi, Distrait, Malin, Rusé, Diabolique)
const HUMEUR_NIVEAU = { 1: "endormi", 2: "decu", 3: "moqueur", 4: "concentre", 5: "mdr" }

// Jouer contre le Fou : 5 niveaux, du Fou endormi au Fou diabolique.
// Les petits niveaux jouent parfois un coup au hasard, pour rester battables.
export const LEVELS = [
  { id: 1, name: "Endormi", mood: "zzz", text: "Il bâille entre chaque coup. Parfait pour débuter.", skill: 0, depth: 1, random: 0.5 },
  { id: 2, name: "Distrait", mood: "?", text: "Il oublie souvent de protéger ses pièces.", skill: 0, depth: 2, random: 0.2 },
  { id: 3, name: "Malin", mood: "!", text: "Il voit les pièges simples. Méfie-toi.", skill: 4, depth: 5, random: 0 },
  { id: 4, name: "Rusé", mood: "!!", text: "Un vrai joueur de club.", skill: 11, depth: 10, movetime: 700, random: 0 },
  { id: 5, name: "Diabolique", mood: "🔥", text: "Le Fou à pleine puissance. Bonne chance…", skill: 20, depth: 18, movetime: 1200, random: 0 },
]

const SAVE = "robotGame"
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* rien */ } }

export function bestBeaten() {
  return read("robotBest", 0)
}

// ---------- Choix du niveau ----------
// Les réglages d'une partie contre le Fou (niveau, couleur, temps), déjà remplis avec les derniers choix.
// Utilisé dans la fenêtre du bas de la page Jouer et sur /robot.
const TEMPS_FOU = [[null, "Sans temps"], [5, "5 min"], [10, "10 min"]]
export function FouOptions() {
  const best = bestBeaten()
  const ouvert = (n) => peutAcceder("niveauFouMax", { niveau: n })
  const [level, setLevel] = useState(() => { const l = read("robotLevel", Math.min(5, best + 1)); return ouvert(l) ? l : 3 })
  const [wall, setWall] = useState(null)
  const [color, setColor] = useState(() => read("robotColor", "random"))
  const [temps, setTemps] = useState(() => read("robotTemps", null))
  const saved = read(SAVE, null)
  useEffect(() => { warmEngine() }, [])

  function start() {
    const me = color === "random" ? (Math.random() < 0.5 ? "w" : "b") : color
    write("robotLevel", level)
    write("robotColor", color)
    write("robotTemps", temps)
    write(SAVE, { level, me, moves: [], time: temps })
    navigate("/robot/partie")
  }

  return (
    <div className="fou-options">
      {saved && saved.moves?.length > 0 && !saved.over && (
        <button className="play-card primary resume-card" onClick={() => navigate("/robot/partie")}>
          <span className="play-icon" aria-hidden="true">♟</span>
          <span><strong>Reprendre ta partie</strong><small>Contre le Fou {LEVELS[saved.level - 1].name.toLowerCase()}, coup {Math.ceil(saved.moves.length / 2)}.</small></span>
        </button>
      )}

      <p className="label">Niveau</p>
      <div className="levels-list" role="radiogroup" aria-label="Niveau du Fou">
        {LEVELS.map((l) => (
          <button key={l.id} role="radio" aria-checked={level === l.id} className={`level-row ${level === l.id ? "on" : ""} ${ouvert(l.id) ? "" : "locked"}`} onClick={() => (ouvert(l.id) ? setLevel(l.id) : setWall(l.id))}>
            <span className={`fou-face lv${l.id}`} aria-hidden="true">
              <FouImg humeur={HUMEUR_NIVEAU[l.id]} size={40} />
              <i>{l.mood}</i>
            </span>
            <span className="level-text">
              <strong>Le Fou {l.name.toLowerCase()} {best >= l.id && <em className="beaten">battu ✓</em>}{!ouvert(l.id) && <em className="club-lock"><Icon name="lock" size={14} /> Club</em>}</strong>
              <small>{l.text}</small>
            </span>
            <span className="level-dots" role="img" aria-label={`Niveau ${l.id} sur 5`}>
              {[1, 2, 3, 4, 5].map((n) => <span key={n} className={n <= l.id ? "on" : ""} />)}
            </span>
          </button>
        ))}
      </div>

      <p className="label spaced">Ta couleur</p>
      <div className="segmented" role="radiogroup" aria-label="Ta couleur">
        {[["w", "♔ Blancs"], ["random", "Au hasard"], ["b", "♚ Noirs"]].map(([c, label]) => (
          <button key={c} role="radio" aria-checked={color === c} className={color === c ? "active" : ""} onClick={() => setColor(c)}>{label}</button>
        ))}
      </div>

      <p className="label spaced">Temps (pour toi)</p>
      <div className="segmented" role="radiogroup" aria-label="Temps">
        {TEMPS_FOU.map(([v, label]) => (
          <button key={label} role="radio" aria-checked={temps === v} className={temps === v ? "active" : ""} onClick={() => setTemps(v)}>{label}</button>
        ))}
      </div>

      <button className="btn primary wide big-go robot-go" onClick={start}>C'est parti</button>
      {wall && (
        <Modal title="Niveau du Club" onClose={() => setWall(null)}>
          <Paywall compact fonctionnalite="niveauFouMax" contexte={{ niveau: wall }} onLater={() => setWall(null)} />
        </Modal>
      )}
    </div>
  )
}

export function RobotSetup() {
  return (
    <main className="page tab-page robot-setup">
      <button className="back-btn" onClick={() => navigate("/jouer")}>← Jouer</button>
      <h1 className="page-title">Jouer contre le Fou</h1>
      <p className="page-sub">Choisis son humeur. Bats-le pour débloquer le niveau suivant.</p>
      <FouOptions />
    </main>
  )
}

// ---------- La partie ----------
export function RobotGame() {
  const saved = read(SAVE, null)
  // partie enregistrée sur un niveau que l'offre actuelle n'ouvre pas → retour au choix du niveau
  if (!saved || !peutAcceder("niveauFouMax", { niveau: saved.level })) {
    navigate("/robot", { replace: true })
    return null
  }
  return <Game key={saved.level + saved.me} initial={saved} />
}

function Game({ initial }) {
  const level = LEVELS[initial.level - 1]
  const me = initial.me
  const bot = me === "w" ? "b" : "w"
  const [moves, setMoves] = useState(initial.moves) // coups en SAN
  const [thinking, setThinking] = useState(false)
  const [hint, setHint] = useState(null) // { from, to }
  const [view, setView] = useState(null)
  const [sheet, setSheet] = useState(null)
  const [resigned, setResigned] = useState(!!initial.resigned)
  const [endClosed, setEndClosed] = useState(false)
  const [toast, setToast] = useState(null)
  const movesRef = useRef(moves)
  const jokerEnCours = useRef(null)
  movesRef.current = moves

  // Rejoue la liste des coups pour obtenir la position et les infos utiles
  const game = useMemo(() => {
    const g = new Chess()
    const steps = moves.map((san) => {
      const m = g.move(san)
      return { from: m.from, to: m.to, fen: g.fen() }
    })
    return { g, steps, fen: g.fen() }
  }, [moves])
  const status = getGameStatus(game.g)
  // Pendule : seulement ton temps compte (le Fou réfléchit à son rythme). À 0 : le Fou gagne au temps.
  const [restant, setRestant] = useState(() => initial.restant ?? (initial.time ? initial.time * 60000 : null))
  const [tombe, setTombe] = useState(!!initial.tombe)
  const restantRef = useRef(restant)
  restantRef.current = restant
  const over = status.over || resigned || tombe
  const n = moves.length
  // Jokers : une de mes cartes colle à la position ? (piège du carnet, ou occasion tactique vue par Stockfish)
  const [chance, setChance] = useState(null) // { fen, carte, best }
  const [joker, setJoker] = useState(null) // { fen, niveau 1-3, from, to, carte }
  const [, setJ] = useState(0)
  useEffect(() => { const on = () => setJ((x) => x + 1); addEventListener("jokers:change", on); return () => removeEventListener("jokers:change", on) }, [])
  function onMonTour(fen, note, avant) {
    let carte = carteDuPiege(fen, me)
    if (!carte && note && avant && (note.mat || note.cp - avant.cp >= 200)) carte = carteDuCoup(fen, note.best, note.cp - avant.cp, note.mat)
    setChance(carte ? { fen, carte, best: note?.best } : { fen, carte: null, best: note?.best })
  }
  useFouPartie({ moves, me, over, winner: status.winner, resigned, mate: status.reason === "checkmate", onMonTour })

  useEffect(() => {
    write(SAVE, { level: initial.level, me, moves, resigned, over, time: initial.time ?? null, restant: restantRef.current, tombe })
  }, [moves, resigned, over, initial.level, me, tombe, initial.time])

  const monTour = !over && game.g.turn() === me
  useEffect(() => {
    if (restant == null || !monTour) return
    let t0 = Date.now()
    const id = setInterval(() => {
      const now = Date.now()
      const r = Math.max(0, restantRef.current - (now - t0))
      t0 = now
      setRestant(r)
      if (r <= 0) setTombe(true)
    }, 250)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monTour, n])

  // Fin de partie : on retient le plus haut niveau battu
  useEffect(() => {
    if (!over) return
    sounds.end()
    markActive()
    if (!resigned && !tombe && status.winner === me && bestBeaten() < level.id) write("robotBest", level.id)
    if (!initial.over) enregistrerPartie({ id: `fou-${Date.now()}`, mode: "fou", adversaire: level.name, coups: n,
      resultat: resigned || tombe ? "defaite" : status.winner === me ? "victoire" : status.winner ? "defaite" : "nul" })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over])

  // Au tour du Fou : il réfléchit (au moins 0,6 s, pour que ce soit naturel), puis joue.
  useEffect(() => {
    if (over || game.g.turn() !== bot) return
    let cancelled = false
    setThinking(true)
    const fen = game.fen
    const started = Date.now()
    ;(async () => {
      let uci
      const legal = game.g.moves({ verbose: true })
      if (Math.random() < level.random) {
        const m = legal[Math.floor(Math.random() * legal.length)]
        uci = m.from + m.to + (m.promotion ?? "")
      } else {
        uci = await bestMove(fen, level)
      }
      const wait = Math.max(0, 600 + Math.random() * 500 - (Date.now() - started))
      setTimeout(() => {
        if (cancelled || movesRef.current.length !== n) return
        const g = new Chess(fen)
        const m = g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
        playSound(m.san)
        setThinking(false)
        setView(null)
        setMoves((ms) => [...ms, m.san])
      }, wait)
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, over])

  function onMove({ from, to, promotion }) {
    if (over || game.g.turn() !== me) return false
    const g = new Chess(game.fen)
    let m
    try { m = g.move({ from, to, promotion }) } catch { return false }
    playSound(m.san)
    setHint(null)
    setJoker(null)
    setView(null)
    setMoves([...moves, m.san])
    return true
  }

  // Joker : 3 niveaux d'aide, un par toucher. 1 joker = l'aide complète sur cette position.
  async function jouerJoker() {
    if (over || game.g.turn() !== me || thinking) return
    setSheet(null)
    const fen = game.fen
    if (joker?.fen === fen) {
      if (joker.niveau < 3) setJoker({ ...joker, niveau: joker.niveau + 1 })
      return
    }
    if (jokerEnCours.current === fen) return // 2e appui pendant que Stockfish cherche : pas de 2e joker
    if (!utiliserJoker()) { dire("jokers"); setSheet("jokers"); return }
    jokerEnCours.current = fen
    const carte = chance?.fen === fen ? chance.carte : carteDuPiege(fen, me)
    let uci = chance?.fen === fen ? chance.best : null
    try { if (!uci) uci = await bestMove(fen, { skill: 20, depth: 12 }) } finally { jokerEnCours.current = null }
    if (movesRef.current.length !== n) return
    if (carte) marquerAide(carte.id)
    direTexte(carte ? `Psst… ça me rappelle ta carte « ${carte.nom} ».` : "Psst… il y a un coup à trouver ici. Regarde bien.")
    setJoker({ fen, niveau: 1, from: uci.slice(0, 2), to: uci.slice(2, 4), carte })
  }

  // Annuler : on retire ton dernier coup (et la réponse du Fou s'il a déjà joué)
  function takeBack() {
    if (thinking || n === 0) return
    // on revient à la dernière position (avant maintenant) où c'était à toi de jouer
    let fixed = n - 1
    while (fixed >= 0 && (fixed % 2 === 0) !== (me === "w")) fixed--
    if (fixed < 0) return
    setMoves(moves.slice(0, fixed))
    setResigned(false)
    setEndClosed(false)
    setHint(null)
    setView(null)
    setSheet(null)
  }

  function flash(text) {
    setToast(text)
    setTimeout(() => setToast((t) => (t === text ? null : t)), 1800)
  }

  function newGame() {
    write(SAVE, { level: initial.level, me, moves: [], time: initial.time ?? null })
    navigate("/robot")
  }

  const live = view === null
  const jokerVu = live && joker?.fen === game.fen ? joker : null
  const jd = jokersDuJour()
  const brille = live && !over && game.g.turn() === me && chance?.fen === game.fen && !!chance.carte && !jokerVu
  const current = live ? n - 1 : view
  const shownFen = live ? game.fen : current < 0 ? new Chess().fen() : game.steps[current].fen
  const last = live ? game.steps[n - 1] : current >= 0 ? game.steps[current] : null
  const step = (d) => setView(Math.max(-1, Math.min(n - 1, current + d)))

  let endTitle = null
  if (over) {
    if (tombe) endTitle = "Temps écoulé : le Fou a gagné"
    else if (resigned) endTitle = "Tu as abandonné"
    else if (status.winner === me) endTitle = `Tu as battu le Fou ${level.name.toLowerCase()} ! 🎉`
    else if (status.winner === bot) endTitle = "Le Fou a gagné"
    else endTitle = "Partie nulle"
  }
  const endText = tombe ? "Ta pendule est tombée à 0." : over && !resigned
    ? status.reason === "checkmate" ? "Échec et mat." : status.reason === "stalemate" ? "Pat : plus aucun coup possible." : "Match nul."
    : ""
  const won = !resigned && !tombe && status.winner === me && level.id < 5
  const nextLevel = won && peutAcceder("niveauFouMax", { niveau: level.id + 1 }) ? LEVELS[level.id] : null
  const nextLocked = won && !nextLevel ? LEVELS[level.id] : null

  return (
    <main className="game-screen">
      <MovesStrip history={moves} current={current} onPick={(i) => setView(i)} />

      <div className="player-row">
        <span className={`fou-face small lv${level.id}`} aria-hidden="true"><FouImg humeur={HUMEUR_NIVEAU[level.id]} size={30} /><i>{level.mood}</i></span>
        <span className="player-info">
          <strong>Le Fou {level.name.toLowerCase()}</strong>
          <small className={thinking ? "your-turn" : ""}>{thinking ? <>réfléchit<span className="dots"><i>.</i><i>.</i><i>.</i></span></> : `joue les ${bot === "w" ? "blancs" : "noirs"}`}</small>
        </span>
      </div>

      <div className="game-board">
        <GameBoard
          fen={shownFen}
          orientation={me === "w" ? "white" : "black"}
          lastMove={last ? { from: last.from, to: last.to } : null}
          movableColor={live && !over && !thinking ? me : "none"}
          onMove={onMove}
          arrows={jokerVu?.niveau >= 3 ? [{ from: jokerVu.from, to: jokerVu.to, color: "--arrow-hint" }] : null}
          highlights={jokerVu?.niveau >= 2 ? { [jokerVu.from]: "good" } : null}
        />
        {toast && <div className="game-toast">{toast}</div>}
        {status.check && live && !over && !toast && <div className="game-toast">Échec !</div>}
        {!live && <button className="back-live" onClick={() => setView(null)}>Revenir à la partie ▶▶</button>}
      </div>

      <div className="player-row">
        <span className={`avatar ${me}`} aria-hidden="true">{me === "w" ? "♔" : "♚"}</span>
        <span className="player-info">
          <strong>Toi{restant != null && <span className={`pendule ${monTour ? "on" : ""} ${restant < 30000 ? "urgent" : ""}`} aria-label="Ton temps">{Math.floor(restant / 60000)}:{String(Math.floor((restant % 60000) / 1000)).padStart(2, "0")}</span>}</strong>
          <small className={!over && !thinking && game.g.turn() === me ? "your-turn" : ""}>
            {over ? "Partie terminée" : game.g.turn() === me ? "À toi de jouer" : "Attends le Fou…"}
          </small>
        </span>
      </div>

      <div className="game-notes">
        {over && endClosed && (
          <div className="game-banner">
            <span>{endTitle}</span>
            <button className="btn primary small" onClick={newGame}>Nouvelle partie</button>
          </div>
        )}
      </div>

      <nav className="game-bar">
        <button onClick={() => setSheet("options")}><BarIcon d="M4 6h16M4 12h16M4 18h16" /><span>Options</span></button>
        <button className={`joker-btn ${brille ? "glow" : ""}`} onClick={jouerJoker} disabled={over || thinking || game.g.turn() !== me}
          aria-label={`Joker, ${jd.restants === Infinity ? "illimités" : `${jd.restants} restant${jd.restants > 1 ? "s" : ""} aujourd'hui`}${brille ? ", une de tes cartes peut servir ici" : ""}`}>
          <BarIcon d="M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM12 8l1.2 2.5 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4z" />
          <span>Joker{jd.restants !== Infinity && <b className="joker-n">{jd.restants}</b>}</span>
        </button>
        <button onClick={takeBack} disabled={thinking || n === 0}><BarIcon d="M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3" /><span>Annuler</span></button>
        <button onClick={() => step(-1)} disabled={current < 0}><BarIcon d="M15 5l-7 7 7 7" /><span>Précédent</span></button>
        <button onClick={() => (current + 1 >= n - 1 ? setView(null) : step(1))} disabled={live}><BarIcon d="M9 5l7 7-7 7" /><span>Suivant</span></button>
      </nav>

      {sheet === "options" && (
        <Sheet onClose={() => setSheet(null)}>
          {!over && <button className="sheet-item danger" onClick={() => setSheet("resign")}><span aria-hidden="true"><Icon name="flag" size={22} /></span>Abandonner</button>}
          <button className="sheet-item" onClick={newGame}><span aria-hidden="true"><Icon name="pawn" size={22} /></span>Nouvelle partie (changer de niveau)</button>
          <button className="sheet-item" onClick={() => navigate("/jouer")}><span aria-hidden="true"><Icon name="exit" size={22} /></span>Quitter</button>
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
          <button className="sheet-item danger" onClick={() => { setResigned(true); setSheet(null) }}><span aria-hidden="true"><Icon name="flag" size={22} /></span>Oui, j'abandonne</button>
          <button className="sheet-item" onClick={() => setSheet(null)}><span aria-hidden="true"><Icon name="undo" size={22} /></span>Non, je continue</button>
        </Sheet>
      )}

      {over && !endClosed && (
        <div className="end-card-wrap">
          <div className="end-card">
            <p className="end-title">{endTitle}</p>
            {endText && <p className="end-text">{endText}</p>}
            {nextLocked && (
              <button className="btn primary wide" onClick={() => navigate("/club?offre=club")}>
                Le Fou {nextLocked.name.toLowerCase()} t'attend dans le Club
              </button>
            )}
            {nextLevel && (
              <button className="btn primary wide" onClick={() => { write(SAVE, { level: nextLevel.id, me, moves: [] }); write("robotLevel", nextLevel.id); navigate("/robot/partie"); location.reload() }}>
                Affronter le Fou {nextLevel.name.toLowerCase()}
              </button>
            )}
            {!resigned && status.winner === bot && (
              <button className="btn primary wide" onClick={takeBack}>Annuler mon dernier coup</button>
            )}
            <button className={`btn wide ${nextLevel || nextLocked ? "" : "primary"}`} onClick={() => { write(SAVE, { level: initial.level, me, moves: [] }); location.reload() }}>Rejouer</button>
            <button className="btn ghost wide" onClick={() => setEndClosed(true)}>Voir l'échiquier</button>
          </div>
        </div>
      )}
    </main>
  )
}

function BarIcon({ d }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
  )
}

function playSound(san) {
  if (san.includes("#")) return
  if (san.includes("+")) sounds.check()
  else if (san.includes("x")) sounds.capture()
  else sounds.move()
}
