// « Le Fou analyse tes parties » (/analyse) : pseudo → parties (chess.com / Lichess) → Stockfish dans
// le navigateur → le Rapport du Fou (3 erreurs récurrentes, exemples, ouvertures) → exercices tirés de ses parties.
import { useEffect, useRef, useState } from "react"
import { Chess } from "chess.js"
import GameBoard from "./GameBoard.jsx"
import Sheet from "../ui/Sheet.jsx"
import Paywall from "./Paywall.jsx"
import { Link } from "../router.jsx"
import { limite } from "../abonnement.js"
import { replique } from "../fou/fou.js"
import { rapport as faireRapport } from "../analyse/calcul.js"
import { analyserParties, lire, ecrire } from "../analyse/moteur.js"
import { lessons } from "../lessons/index.js"
import { CEINTURES, ceintureConseillee, conseillerCeinture } from "../ceintures/programme.js"

const fr = (x) => Number(x).toLocaleString("fr-FR")
const SITES = [{ id: "chesscom", nom: "chess.com" }, { id: "lichess", nom: "Lichess" }]
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* plein */ } }

export default function AnalyseFou() {
  const [site, setSite] = useState(() => read("analyseSite", "chesscom"))
  const [pseudo, setPseudo] = useState(() => read("analysePseudo", ""))
  const [etape, setEtape] = useState("form") // form | charge | analyse | rapport | exos
  const [erreur, setErreur] = useState(null)
  const [avert, setAvert] = useState(null)
  const [progres, setProgres] = useState({ fait: 0, total: 0 })
  const [phrase, setPhrase] = useState("")
  const [rap, setRap] = useState(null)
  const [sheet, setSheet] = useState(null) // { type: "exemple", ex } | { type: "mur", f }
  // chaque lancement a son propre jeton : « Arrêter » ou un nouveau lancement rendent les anciens muets
  const course = useRef(null)
  const arreter = () => { if (course.current) { course.current.stop = true; course.current.ctrl.abort() } course.current = null }
  const enCours = read("analyseEnCours", null)

  // une phrase drôle du Fou toutes les 5 s pendant l'attente
  useEffect(() => {
    if (etape !== "analyse" && etape !== "charge") return
    setPhrase(replique("analyse"))
    const t = setInterval(() => setPhrase(replique("analyse")), 5000)
    return () => clearInterval(t)
  }, [etape])
  useEffect(() => () => arreter(), [])

  // dernier rapport gardé : on le réaffiche sans tout refaire
  useEffect(() => { lire("dernierRapport").then((r) => { if (r && etape === "form" && !enCours) { setRap(r); setEtape("rapport") } }) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function lancer(s = site, p = pseudo) {
    setErreur(null)
    setAvert(null)
    write("analyseSite", s)
    write("analysePseudo", p)
    write("analyseEnCours", { site: s, pseudo: p })
    setEtape("charge")
    arreter()
    const moi = { stop: false, ctrl: new AbortController() }
    course.current = moi
    const fini = () => moi.stop || course.current !== moi
    let data
    try {
      const r = await fetch(`/api/parties?site=${s}&pseudo=${encodeURIComponent(p.trim())}`, { signal: moi.ctrl.signal })
      data = await r.json()
      if (!r.ok) throw new Error(data.message ?? "Petit bug de mon côté. Réessaie dans 1 minute.")
    } catch (e) {
      if (fini()) return
      write("analyseEnCours", null)
      setErreur(e.message.startsWith("Unexpected") || e.message.includes("fetch") ? "Je n'arrive pas à joindre le serveur. Réessaie dans 1 minute." : e.message)
      setEtape("form")
      return
    }
    if (fini()) return
    const max = limite("partiesAnalysees") ?? 10
    const parties = data.parties.slice(0, max)
    if (!parties.length) { write("analyseEnCours", null); setErreur("Aucune partie classique trouvée pour ce pseudo."); setEtape("form"); return }
    setAvert(data.avertissement)
    setProgres({ fait: 0, total: parties.length })
    setEtape("analyse")
    const t0 = performance.now()
    const analyses = await analyserParties(parties, { onProgres: (fait, total) => setProgres({ fait, total }), arret: fini })
    if (fini()) return
    const r = { ...faireRapport(analyses), site: s, pseudo: p.trim(), duree: Math.round((performance.now() - t0) / 1000), max, total: data.parties.length }
    await ecrire("dernierRapport", r)
    if (fini()) return
    write("analyseEnCours", null)
    setRap(r)
    setEtape("rapport")
  }

  if (etape === "charge" || etape === "analyse") {
    const pct = progres.total ? Math.round((progres.fait / progres.total) * 100) : 0
    return (
      <main className="page tab-page analyse-attente">
        <h1 className="page-title">Le Fou lit tes parties</h1>
        <p className="analyse-progres" role="status">
          {etape === "charge" ? "Je récupère tes parties…" : `Partie ${Math.min(progres.fait + 1, progres.total)} / ${progres.total} en cours…`}
        </p>
        <div className="analyse-barre" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><span style={{ width: `${pct}%` }} /></div>
        <div className="analyse-fou">
          <img src="/brand/mark.svg" alt="" width="64" height="64" />
          <p aria-live="polite">{phrase}</p>
        </div>
        {avert && <p className="game-hint center">{avert}</p>}
        <p className="game-hint center">Tu peux fermer la page : la prochaine fois, je reprends là où j'en étais.</p>
        <button className="btn ghost wide" onClick={() => { arreter(); write("analyseEnCours", null); setEtape("form") }}>Arrêter</button>
      </main>
    )
  }

  if (etape === "exos" && rap) return <Exercices rap={rap} onFin={() => setEtape("rapport")} onMur={() => setSheet({ type: "mur", f: "rapportComplet" })} sheet={sheet} setSheet={setSheet} />

  if (etape === "rapport" && rap) return <Rapport rap={rap} onExos={() => setEtape("exos")} onNouveau={() => setEtape("form")} sheet={sheet} setSheet={setSheet} />

  return (
    <main className="page tab-page">
      <h1 className="page-title">Analyse</h1>
      <p className="analyse-accroche">« Donne-moi ton pseudo. Je te dis pourquoi tu perds. »</p>
      <form className="analyse-form" onSubmit={(e) => { e.preventDefault(); if (pseudo.trim()) lancer() }}>
        <div className="segmented" role="radiogroup" aria-label="Site d'échecs">
          {SITES.map((x) => (
            <button type="button" key={x.id} role="radio" aria-checked={site === x.id} className={site === x.id ? "active" : ""} onClick={() => setSite(x.id)}>{x.nom}</button>
          ))}
        </div>
        <label className="label spaced" htmlFor="pseudo">Ton pseudo {SITES.find((x) => x.id === site).nom}</label>
        <input id="pseudo" className="input wide" value={pseudo} onChange={(e) => setPseudo(e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck="false" placeholder="ex. MagnusCarlsen" maxLength={30} />
        {erreur && <p className="error" role="alert">{erreur}</p>}
        <button className="btn primary wide" type="submit" disabled={!pseudo.trim()}>Analyser mes parties</button>
      </form>
      {enCours && <button className="btn wide" onClick={() => { setSite(enCours.site); setPseudo(enCours.pseudo); lancer(enCours.site, enCours.pseudo) }}>Reprendre l'analyse de {enCours.pseudo}</button>}
      {rap && <button className="btn ghost wide" onClick={() => setEtape("rapport")}>Revoir mon dernier rapport</button>}
      <p className="game-hint center">Le Fou lit tes {limite("partiesAnalysees") ?? 10} dernières parties (bullet, blitz, rapide). Tout se calcule sur ton téléphone.</p>
    </main>
  )
}

// Avec le classement moyen et la précision, le Fou conseille une ceinture de départ (examens sans les leçons)
function CeintureConseillee({ rap }) {
  const n = rap.elo ? ceintureConseillee(rap.elo, rap.precision) : 1
  useEffect(() => { if (n > 1) conseillerCeinture(n) }, [n])
  if (n <= 1) return null
  const c = CEINTURES.find((x) => x.n === n)
  return (
    <div className="analyse-fou">
      <img src="/brand/mark.svg" alt="" width="48" height="48" />
      <div>
        <p>Classement moyen {fr(rap.elo)} : avec ton niveau, tu peux enchaîner les examens jusqu'à la ceinture {c.nom.toLowerCase()} {c.emoji}, sans faire les leçons.</p>
        <Link to="/ceintures" className="btn small">Voir mes ceintures</Link>
      </div>
    </div>
  )
}

function Rapport({ rap, onExos, onNouveau, sheet, setSheet }) {
  const complet = !!limite("rapportComplet")
  const n = rap.parties
  const best = rap.ouvertures.filter((o) => o.parties >= 2).sort((a, b) => b.victoires - a.victoires || a.perteMoyenne - b.perteMoyenne)
  const leconPour = (nom) => {
    const mot = (nom ?? "").split(" ")[0]?.toLowerCase()
    return mot && mot.length > 3 ? lessons.find((l) => l.ouverture?.toLowerCase().includes(mot)) : null
  }
  return (
    <main className="page tab-page analyse-rapport">
      <h1 className="page-title">Le Rapport du Fou</h1>
      <p className="page-sub">{rap.pseudo} · {n} parties lues</p>

      <div className="analyse-resume">
        <img src="/brand/mark.svg" alt="" width="56" height="56" />
        <p>{rap.resume}</p>
      </div>

      <div className="analyse-chiffres">
        <div><b>{rap.precision} %</b><span>précision</span></div>
        <div><b>{fr(rap.parPartie.gaffes)}</b><span>gaffes par partie</span></div>
        <div><b>{fr(rap.parPartie.erreurs)}</b><span>erreurs par partie</span></div>
        <div><b>{fr(rap.parPartie.imprecisions)}</b><span>imprécisions par partie</span></div>
      </div>
      <CeintureConseillee rap={rap} />

      <h2 className="section-title">Tes 3 erreurs qui reviennent</h2>
      {!rap.erreurs.length && <p className="game-hint">Rien qui revient souvent. Joue encore quelques parties et reviens me voir.</p>}
      {rap.erreurs.map((e, i) => {
        const cache = !complet && i > 0
        return (
          <section key={e.id} className={`analyse-erreur ${cache ? "floue" : ""}`}>
            <p className="analyse-erreur-n">{e.nombre} fois en {n} parties</p>
            {cache ? (
              <>
                <h3 aria-label="Erreur cachée">Erreur n° {i + 1}</h3>
                <p className="analyse-flou" aria-hidden="true">Explication et exemples réservés à Maître.</p>
                <button className="btn primary" onClick={() => setSheet({ type: "mur", f: "rapportComplet" })}>Débloquer</button>
              </>
            ) : (
              <>
                <h3>{i + 1}. {e.nom}</h3>
                <p>{e.explication}</p>
                <div className="analyse-exemples">
                  {e.exemples.slice(0, complet ? 3 : 1).map((ex, k) => (
                    <button key={k} className="btn small" onClick={() => setSheet({ type: "exemple", ex, nom: e.nom })}>Exemple {k + 1} · coup {ex.numero}</button>
                  ))}
                </div>
              </>
            )}
          </section>
        )
      })}

      <h2 className="section-title">Tes ouvertures</h2>
      <div className="analyse-table-wrap">
        <table className="analyse-table">
          <thead><tr><th scope="col">Ouverture</th><th scope="col">Parties</th><th scope="col">Victoires</th><th scope="col"><abbr title="Centipions perdus par coup, en moyenne">Perte</abbr></th></tr></thead>
          <tbody>
            {rap.ouvertures.slice(0, 8).map((o) => {
              const l = leconPour(o.nom)
              const tag = best[0] === o ? " meilleure" : best.at(-1) === o && best.length > 1 ? " pire" : ""
              return (
                <tr key={o.nom + o.couleur} className={tag}>
                  <th scope="row">{o.nom} <small>({o.couleur === "w" ? "blancs" : "noirs"})</small>{tag && <em>{tag === " meilleure" ? " · ta meilleure" : " · à revoir"}</em>}{l && <> · <Link to={`/ecole/${l.id}`}>leçon</Link></>}</th>
                  <td>{o.parties}</td><td>{o.victoires} %</td><td>{o.perteMoyenne}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <h2 className="section-title">Ton programme de la semaine</h2>
      <p className="game-hint">« Retrouve le bon coup dans TA partie » : les positions où tu t'es trompé deviennent des exercices.</p>
      <button className="btn primary wide" onClick={onExos}>Commencer mon programme</button>
      <button className="btn ghost wide" onClick={onNouveau}>Analyser un autre pseudo</button>
      <p className="game-hint center">Analyse faite en {rap.duree} s sur cet appareil.</p>

      {sheet?.type === "exemple" && <ExempleSheet ex={sheet.ex} nom={sheet.nom} onClose={() => setSheet(null)} />}
      {sheet?.type === "mur" && (
        <Sheet onClose={() => setSheet(null)}>
          <Paywall compact fonctionnalite={sheet.f} onLater={() => setSheet(null)} />
        </Sheet>
      )}
    </main>
  )
}

const sanDe = (fen, uci) => { try { return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san } catch { return uci } }
function ExempleSheet({ ex, nom, onClose }) {
  const moi = new Chess(ex.fen).turn()
  return (
    <Sheet onClose={onClose}>
      <p className="sheet-title">{nom} · coup {ex.numero}</p>
      <div className="analyse-board">
        <GameBoard fen={ex.fen} orientation={moi === "w" ? "white" : "black"} movableColor="none"
          highlights={{ [ex.joue.slice(0, 2)]: "bad", [ex.joue.slice(2, 4)]: "bad", ...(ex.bon ? { [ex.bon.slice(2, 4)]: "good" } : {}) }}
          arrows={ex.bon ? [{ from: ex.bon.slice(0, 2), to: ex.bon.slice(2, 4), color: "--arrow-hint" }] : null} />
      </div>
      <p className="analyse-coups"><span className="bad">Tu as joué {ex.san}</span>{ex.bon && <> · <span className="good">Le bon coup : {sanDe(ex.fen, ex.bon)}</span></>}</p>
      {ex.url && <a className="btn ghost wide" href={ex.url} target="_blank" rel="noopener">Voir la partie</a>}
    </Sheet>
  )
}

// ---------- Exercices « Retrouve le bon coup », avec révision espacée ----------
// raté → revient demain ; réussi → dans 3 jours, puis 7 jours.
const jour = () => new Date().toLocaleDateString("sv-SE")
const plus = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("sv-SE") }
function Exercices({ rap, onFin, onMur, sheet, setSheet }) {
  const complet = !!limite("rapportComplet")
  const [suivi, setSuivi] = useState(() => read("exosAnalyse", {}))
  const id = (x) => `${x.partieId}:${x.numero}`
  // La liste du jour est choisie une fois par jour et gardée : la rouvrir ne donne pas 3 exercices de plus.
  // Les exercices vivent dans leur propre banque (exosAnalyse) : un nouveau rapport ne les efface pas.
  // En Gratuit, seulement l'erreur que le rapport montre (la n° 1) : les autres restent cachées.
  const [dus] = useState(() => {
    const garde = read("exosDuJour", null)
    if (garde?.jour === jour()) return garde.liste.filter((x) => suivi[id(x)]?.fait !== jour())
    const permis = complet ? rap.tousDetecteurs : rap.erreurs.slice(0, 1)
    const duRapport = permis.flatMap((e) => e.exemples.filter((x) => x.bon).map((x) => ({ fen: x.fen, bon: x.bon, numero: x.numero, partieId: x.partieId, perte: x.perte, nom: e.nom })))
    const deLaBanque = Object.values(suivi).map((v) => v.x).filter((x) => x && (complet || permis.some((e) => e.nom === x.nom)))
    const vus = new Set()
    const liste = [...deLaBanque, ...duRapport]
      .filter((x) => !vus.has(id(x)) && vus.add(id(x)) && (suivi[id(x)]?.due ?? jour()) <= jour())
      .sort((a, b) => b.perte - a.perte)
      .slice(0, complet ? 10 : 3)
    write("exosDuJour", { jour: jour(), liste })
    return liste
  })
  const [i, setI] = useState(0)
  const [verdict, setVerdict] = useState(null) // "ok" | "non"
  const x = dus[i]
  function noter(ok) {
    const s = suivi[id(x)] ?? { pas: 0 }
    const pas = ok ? s.pas + 1 : 0
    const n = { ...suivi, [id(x)]: { pas, due: ok ? plus(pas >= 2 ? 7 : 3) : plus(1), fait: jour(), x } }
    setSuivi(n)
    write("exosAnalyse", n)
    setVerdict(ok ? "ok" : "non")
  }
  if (!x) {
    return (
      <main className="page tab-page">
        <h1 className="page-title">Programme du jour</h1>
        <p className="analyse-resume-txt">C'est tout pour aujourd'hui ! Reviens demain : tes positions ratées reviendront.</p>
        {!complet && <button className="btn primary wide" onClick={onMur}>Tout le programme avec Maître</button>}
        <button className="btn wide" onClick={onFin}>Retour au rapport</button>
        {sheet?.type === "mur" && <Sheet onClose={() => setSheet(null)}><Paywall compact fonctionnalite={sheet.f} onLater={() => setSheet(null)} /></Sheet>}
      </main>
    )
  }
  const moi = new Chess(x.fen).turn()
  return (
    <main className="page tab-page">
      <h1 className="page-title">Retrouve le bon coup</h1>
      <p className="page-sub">Exercice {i + 1} / {dus.length} · {x.nom} · coup {x.numero} de ta partie</p>
      <div className="analyse-board">
        <GameBoard key={id(x)} fen={x.fen} orientation={moi === "w" ? "white" : "black"} movableColor={verdict ? "none" : moi}
          onMove={({ from, to, promotion }) => { noter(from + to === x.bon.slice(0, 4) && (!x.bon[4] || promotion === x.bon[4])); return true }}
          arrows={verdict ? [{ from: x.bon.slice(0, 2), to: x.bon.slice(2, 4), color: "--arrow-hint" }] : null} />
      </div>
      {verdict === "ok" && <p className="analyse-verdict good" role="status">Bravo ! C'était bien {sanDe(x.fen, x.bon)}. Il revient dans quelques jours.</p>}
      {verdict === "non" && <p className="analyse-verdict bad" role="status">Pas tout à fait : le bon coup était {sanDe(x.fen, x.bon)}. Il revient demain.</p>}
      {verdict && <button className="btn primary wide" onClick={() => { setVerdict(null); setI(i + 1) }}>Suivant</button>}
      {!verdict && <button className="btn ghost wide" onClick={() => noter(false)}>Je ne trouve pas</button>}
    </main>
  )
}
