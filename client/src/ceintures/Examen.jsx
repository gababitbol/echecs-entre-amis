// L'examen d'une ceinture : 3 épreuves d'affilée (PLAN-ceintures.md §3).
//   1. Positions : 10 positions (9 pour la blanche), 90 s chacune, il faut 80 % (positions vérifiées par Stockfish, tirées au hasard).
//   2. Partie contre le Fou au niveau de la ceinture (blanche : mater roi + dame contre roi en moins de 50 coups).
//   3. Question piège (à partir de la verte) : trouver le coup qui punit l'erreur adverse.
// Pendant l'examen, le Fou ne se moque jamais (mode calme) et les jokers sont interdits.
import { useEffect, useMemo, useRef, useState } from "react"
import { Chess } from "chess.js"
import GameBoard from "../components/GameBoard.jsx"
import { Link, navigate } from "../router.jsx"
import { bestMove } from "../engine.js"
import { dire, direTexte, nouvellePartie } from "../fou/fou.js"
import { lessons } from "../lessons/index.js"
import { CEINTURES, etatCeintures, examen, noterTentative } from "./programme.js"
import POSITIONS from "./positions.json"
import Diplome from "./Diplome.jsx"
import FouImg from "../fou/FouImg.jsx"

const SECONDES = 90
const melanger = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1])
// Le Fou adversaire, selon la ceinture (aléa = part de coups joués au hasard)
const NIVEAU = { 2: { skill: 0, depth: 1, alea: 0.55 }, 3: { skill: 3, depth: 4, alea: 0.3 }, 4: { skill: 6, depth: 6, alea: 0.15 }, 5: { skill: 10, depth: 8, alea: 0.05 }, 6: { skill: 14, depth: 10, alea: 0 }, 7: { skill: 18, depth: 12, alea: 0 } }

// Jusqu'à 10 positions : d'abord celles de la ceinture, puis des ceintures d'avant (jamais de la suivante).
// La blanche n'en a que 9 : son examen en compte 9. Il faut 80 % de bonnes réponses (8 sur 10).
const nombrePositions = (n) => Math.min(10, POSITIONS.filter((p) => p.n <= n).length)
const seuilPositions = (n) => Math.ceil(nombrePositions(n) * 0.8)
function tirerPositions(n) {
  const propres = melanger(POSITIONS.filter((p) => p.n === n))
  const avant = melanger(POSITIONS.filter((p) => p.n < n))
  return [...propres.slice(0, 7), ...avant, ...propres.slice(7)].slice(0, nombrePositions(n)).sort(() => Math.random() - 0.5)
}
// Roi + dame contre roi, placés au hasard (position légale, pas d'échec au départ)
function positionRoiDame() {
  for (;;) {
    const cases = melanger(Array.from({ length: 64 }, (_, i) => "abcdefgh"[i % 8] + (Math.floor(i / 8) + 1)))
    const [K, Q, k] = cases
    const g = new Chess()
    g.clear()
    g.put({ type: "k", color: "w" }, K); g.put({ type: "q", color: "w" }, Q); g.put({ type: "k", color: "b" }, k)
    const fen = g.fen()
    try {
      const t = new Chess(fen)
      if (!t.inCheck() && !t.isGameOver() && Math.abs(K.charCodeAt(0) - k.charCodeAt(0)) + Math.abs(+K[1] - +k[1]) > 2) {
        // c'est aux blancs : le roi noir ne doit pas être en échec dans la position de départ
        const b = new Chess(fen.replace(" w ", " b "))
        if (!b.inCheck()) return fen
      }
    } catch { /* position impossible : on recommence */ }
  }
}
function questionPiege(n) {
  const pool = lessons.filter((l) => l.erreur !== undefined && CEINTURES.filter((c) => c.n <= n).some((c) => c.modules.some((m) => m.lecons.includes(l.id))))
  const l = melanger(pool)[0]
  const g = new Chess()
  for (const san of l.coups.slice(0, l.erreur + 1)) g.move(san)
  const fen = g.fen()
  const m = new Chess(fen).move(l.coups[l.erreur + 1])
  return { fen, uci: m.from + m.to + (m.promotion ?? ""), san: m.san, nom: l.nom, lecon: l.id }
}

export default function Examen({ n }) {
  const c = CEINTURES.find((x) => x.n === n)
  const e = c && examen(c)
  const [etape, setEtape] = useState("intro") // intro | positions | partie | piege | fin
  const [scores, setScores] = useState({})
  const [resultat, setResultat] = useState(null)
  const [debut, setDebut] = useState(0) // heure de départ : un examen fini dans un autre onglet annule celui-ci
  const [, maj] = useState(0)
  useEffect(() => { const on = () => maj((x) => x + 1); addEventListener("ceintures:change", on); addEventListener("storage", on); return () => { removeEventListener("ceintures:change", on); removeEventListener("storage", on) } }, [])
  useEffect(() => { nouvellePartie({ calme: true }) }, [])

  if (!c) return <main className="page tab-page"><p>Ceinture inconnue.</p></main>
  if (!e.ouvert && !resultat && etape === "intro") {
    return (
      <main className="page tab-page">
        <h1 className="page-title">Examen de la ceinture {c.nom.toLowerCase()}</h1>
        <p className="game-hint">{e.obtenue ? "Tu as déjà cette ceinture. Bravo !" : !e.offre ? "Cet examen est dans le Club." : e.attente ? `Tu pourras le repasser dans ${Math.ceil(e.attente / 3600000)} h.` : !e.precedente ? "Passe d'abord l'examen de la ceinture précédente." : "Termine d'abord les 4 modules (les 4 barrettes)."}</p>
        <Link to="/ceintures" className="btn primary wide">Retour aux ceintures</Link>
      </main>
    )
  }

  function commencer() {
    if (!examen(c, etatCeintures()).ouvert) return maj((x) => x + 1) // plus ouvert (raté dans un autre onglet…)
    setDebut(Date.now()); dire("examen"); setEtape("positions")
  }
  function finir(s) {
    if (etatCeintures().tentatives.some((t) => t.n === n && t.t >= debut)) { setResultat({ doublon: true, scores: s }); setEtape("fin"); return }
    const ok = s.positions >= seuilPositions(n) && s.partie === true && (n < 4 || s.piege === true)
    const diplome = noterTentative(n, s, ok)
    setResultat({ ok, scores: s, diplome })
    setEtape("fin")
    if (ok) dire("victoire")
  }
  const suite = (cle, v) => {
    const s = { ...scores, [cle]: v }
    setScores(s)
    // examen raté dès qu'une épreuve est ratée : inutile d'enchaîner
    if (cle === "positions") { if (v < seuilPositions(n)) return finir(s); return setEtape("partie") }
    if (cle === "partie") { if (!v || n < 4) return finir(s); return setEtape("piege") }
    finir(s)
  }

  if (etape === "intro") {
    return (
      <main className="page tab-page examen">
        <h1 className="page-title">Examen · ceinture {c.nom.toLowerCase()} {c.emoji}</h1>
        <ol className="examen-epreuves">
          <li><b>Positions</b> : {nombrePositions(n)} positions, 90 secondes chacune. Il en faut {seuilPositions(n)}.</li>
          <li><b>Partie contre le Fou</b> : {n === 1 ? "mate avec roi + dame contre roi, en moins de 50 coups." : "gagne une partie au niveau de la ceinture."}</li>
          {n >= 4 && <li><b>Question piège</b> : trouve le coup qui punit l'erreur adverse.</li>}
        </ol>
        <p className="game-hint">Pas de joker pendant l'examen. Le Fou se tait (enfin, presque).</p>
        <button className="btn primary wide" onClick={commencer}>Commencer l'examen</button>
        <Link to="/ceintures" className="btn ghost wide">Plus tard</Link>
      </main>
    )
  }
  if (etape === "positions") return <EpreuvePositions n={n} onFin={(v) => suite("positions", v)} />
  if (etape === "partie") return <EpreuvePartie n={n} onFin={(v) => suite("partie", v)} />
  if (etape === "piege") return <EpreuvePiege n={n} onFin={(v) => suite("piege", v)} />
  return <Resultat c={c} r={resultat} />
}

function Chrono({ fin }) {
  const [, tick] = useState(0)
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 250); return () => clearInterval(t) }, [])
  const reste = Math.max(0, Math.ceil((fin - Date.now()) / 1000))
  return <span className={`examen-chrono ${reste <= 10 ? "urgent" : ""}`} role="timer" aria-label={`${reste} secondes`}>{reste} s</span>
}

// Une position à résoudre : un coup, 90 s. Un mat différent mais aussi bon compte juste.
function Position({ p, numero, total, onReponse }) {
  const [fin] = useState(() => Date.now() + SECONDES * 1000)
  const [rep, setRep] = useState(null)
  const fait = useRef(false)
  const moi = new Chess(p.fen).turn()
  const repondre = (ok) => { if (fait.current) return; fait.current = true; setRep(ok); setTimeout(() => onReponse(ok), 1100) }
  useEffect(() => { const t = setTimeout(() => repondre(false), SECONDES * 1000); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  function onMove({ from, to, promotion }) {
    const g = new Chess(p.fen)
    let m
    try { m = g.move({ from, to, promotion }) } catch { return false }
    repondre(m.from + m.to + (m.promotion ?? "") === p.uci || (p.mat === 1 && g.isCheckmate()))
    return true
  }
  return (
    <main className="page tab-page examen">
      <p className="examen-tete"><span>Épreuve 1 · position {numero} / {total}</span><Chrono fin={fin} /></p>
      <p className="examen-consigne">{moi === "w" ? "Les blancs" : "Les noirs"} jouent{p.mat ? ` et matent${p.mat > 1 ? ` en ${p.mat}` : ""}` : " et gagnent"}. Trouve le meilleur coup.</p>
      <div className="analyse-board">
        <GameBoard fen={p.fen} orientation={moi === "w" ? "white" : "black"} movableColor={rep === null ? moi : "none"} onMove={onMove}
          arrows={rep === false ? [{ from: p.uci.slice(0, 2), to: p.uci.slice(2, 4), color: "--arrow-hint" }] : null} />
      </div>
      {rep !== null && <p className={`analyse-verdict ${rep ? "good" : "bad"}`} role="status">{rep ? "Juste !" : `Le bon coup : ${p.san}`}</p>}
    </main>
  )
}
function EpreuvePositions({ n, onFin }) {
  const liste = useMemo(() => tirerPositions(n), [n])
  const [i, setI] = useState(0)
  const [justes, setJustes] = useState(0)
  const p = liste[i]
  return <Position key={i} p={p} numero={i + 1} total={liste.length} onReponse={(ok) => {
    const j = justes + (ok ? 1 : 0)
    if (i + 1 >= liste.length) onFin(j)
    else { setJustes(j); setI(i + 1) }
  }} />
}

// Épreuve 2 : la partie contre le Fou
function EpreuvePartie({ n, onFin }) {
  const [depart] = useState(() => (n === 1 ? positionRoiDame() : new Chess().fen()))
  const [moi] = useState(() => (n === 1 ? "w" : Math.random() < 0.5 ? "w" : "b"))
  const [coups, setCoups] = useState([])
  const [fini, setFini] = useState(null)
  const g = useMemo(() => { const x = new Chess(depart); for (const s of coups) x.move(s); return x }, [depart, coups])
  const mesCoups = coups.filter((_, i) => (new Chess(depart).turn() === moi ? i % 2 === 0 : i % 2 === 1)).length
  useEffect(() => {
    if (fini) return
    if (g.isCheckmate()) return terminer(g.turn() !== moi)
    if (g.isGameOver()) return terminer(false, "nulle")
    if (n === 1 && mesCoups >= 50) return terminer(false, "50")
    if (g.turn() === moi) return
    let annule = false
    ;(async () => {
      const legal = g.moves({ verbose: true })
      const niv = NIVEAU[n] ?? { skill: 20, depth: 10, alea: 0 }
      let uci
      if (Math.random() < niv.alea) { const m = legal[Math.floor(Math.random() * legal.length)]; uci = m.from + m.to + (m.promotion ?? "") }
      else uci = await bestMove(g.fen(), n === 1 ? { skill: 20, depth: 10 } : niv)
      await new Promise((r) => setTimeout(r, 500))
      if (annule) return
      const x = new Chess(g.fen())
      const m = x.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })
      setCoups((c) => [...c, m.san])
    })()
    return () => { annule = true }
  }, [coups.length, fini]) // eslint-disable-line react-hooks/exhaustive-deps
  function terminer(gagne, pourquoi) {
    setFini({ gagne, pourquoi })
    if (!gagne) direTexte(pourquoi === "50" ? "50 coups, et pas de mat. On s'entraîne et on revient !" : "Pas cette fois. Respire, et tu la repasses demain.")
    setTimeout(() => onFin(gagne), 1800)
  }
  function onMove({ from, to, promotion }) {
    if (fini || g.turn() !== moi) return false
    const x = new Chess(g.fen())
    let m
    try { m = x.move({ from, to, promotion }) } catch { return false }
    setCoups([...coups, m.san])
    return true
  }
  return (
    <main className="page tab-page examen">
      <p className="examen-tete"><span>Épreuve 2 · {n === 1 ? "mate le roi seul" : "partie contre le Fou"}</span>{n === 1 && <span className="examen-chrono">{mesCoups} / 50 coups</span>}</p>
      <p className="examen-consigne">Tu joues les {moi === "w" ? "blancs" : "noirs"}. {n === 1 ? "Mate avec ta dame et ton roi." : "Gagne la partie."}</p>
      <div className="analyse-board">
        <GameBoard fen={g.fen()} orientation={moi === "w" ? "white" : "black"} movableColor={!fini && g.turn() === moi ? moi : "none"} onMove={onMove} />
      </div>
      {fini && <p className={`analyse-verdict ${fini.gagne ? "good" : "bad"}`} role="status">{fini.gagne ? "Échec et mat ! Épreuve réussie." : fini.pourquoi === "nulle" ? "Partie nulle : il fallait gagner." : fini.pourquoi === "50" ? "50 coups sans mat." : "Le Fou a gagné cette fois."}</p>}
      {!fini && <button className="btn ghost wide" onClick={() => terminer(false, "abandon")}>Abandonner l'épreuve</button>}
    </main>
  )
}

// Épreuve 3 : question piège tirée des leçons
function EpreuvePiege({ n, onFin }) {
  const [q] = useState(() => questionPiege(n))
  return <Position p={{ ...q, mat: null }} numero={1} total={1} onReponse={onFin} />
}

function Resultat({ c, r }) {
  if (r.doublon) return <main className="page tab-page examen"><h1 className="page-title">Examen déjà terminé</h1><p className="game-hint">Cet examen a été fini dans un autre onglet : celui-ci ne compte pas.</p><Link to="/ceintures" className="btn primary wide">Retour aux ceintures</Link></main>
  if (r.ok) return <Diplome n={c.n} diplome={r.diplome} nouveau />
  const rate = r.scores.positions !== undefined && r.scores.positions < seuilPositions(c.n) ? "positions" : r.scores.partie === false ? "partie" : "piege"
  const texte = { positions: `Les positions ont coincé : ${r.scores.positions}/${nombrePositions(c.n)} (il en faut ${seuilPositions(c.n)}).`, partie: "La partie contre le Fou a coincé.", piege: "La question piège a coincé." }[rate]
  // 3 exercices pour s'entraîner sur ce qui a coincé : les leçons de la ceinture
  const exos = c.modules.flatMap((m) => m.lecons).slice(0, 3).map((id) => lessons.find((l) => l.id === id)).filter(Boolean)
  return (
    <main className="page tab-page examen">
      <h1 className="page-title">Pas encore…</h1>
      <div className="analyse-fou"><FouImg humeur="encourageant" size={56} /><p>{texte} Tu peux repasser l'examen dans 24 h. En attendant, 3 exercices pour être prêt :</p></div>
      <div className="examen-exos">
        {exos.map((l) => <Link key={l.id} to={`/ecole/${l.id}`} className="btn wide">{l.nom}</Link>)}
      </div>
      <button className="btn ghost wide" onClick={() => navigate("/ceintures")}>Retour aux ceintures</button>
    </main>
  )
}
