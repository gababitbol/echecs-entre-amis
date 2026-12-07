import { useEffect, useState } from "react"
import Sheet from "../ui/Sheet.jsx"
import Icon from "../components/Icons.jsx"
import { navigate } from "../router.jsx"
import { AIDES, AVANTAGES, sujetDe } from "./textes.js"
import { direTexte } from "../fou/fou.js"
import FouImg from "../fou/FouImg.jsx"

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* plein */ } }

// Le « ? » de chaque écran + la bulle du Fou à la toute 1re ouverture de l'écran.
export default function AideEcran({ path, enJeu }) {
  const sujet = sujetDe(path)
  const [ouvert, setOuvert] = useState(false)
  useEffect(() => {
    setOuvert(false)
    if (!sujet) return
    const vus = read("aideVue", [])
    if (vus.includes(sujet)) return
    const t = setTimeout(() => { direTexte(AIDES[sujet].bulle); write("aideVue", [...read("aideVue", []), sujet]) }, 900)
    return () => clearTimeout(t)
  }, [sujet])
  if (!sujet) return null
  return (
    <>
      <button className={`aide-btn ${enJeu ? "en-jeu" : ""}`} onClick={() => setOuvert(true)} aria-label={`Comment ça marche : ${AIDES[sujet].titre}`}>?</button>
      {ouvert && <AideSheet sujet={sujet} onClose={() => setOuvert(false)} />}
    </>
  )
}

export function AideSheet({ sujet, onClose }) {
  const a = AIDES[sujet]
  return (
    <Sheet label={`Comment ça marche : ${a.titre}`} onClose={onClose}>
      <div className="sheet-body aide-sheet">
        <div className="aide-head">
          <span className="aide-img" aria-hidden="true"><FouImg humeur="encourageant" size={44} /><Icon name={a.icone} size={26} /></span>
          <p className="sheet-title">Comment ça marche : {a.titre.toLowerCase()}</p>
        </div>
        <ol className="aide-etapes">{a.etapes.map((e) => <li key={e}>{e}</li>)}</ol>
        <button className="btn wide" onClick={() => { onClose(); navigate("/aide") }}>Tout comprendre en 1 page</button>
      </div>
    </Sheet>
  )
}

// Page Moi → « Comment ça marche » : tout au même endroit
export function AidePage() {
  return (
    <main className="page tab-page aide-page">
      <button className="back-btn" onClick={() => (history.length > 1 ? history.back() : navigate("/moi"))}>← Retour</button>
      <h1 className="page-title">Comment ça marche</h1>
      <p className="page-sub">Tout Fou du Roi en 2 minutes. Promis, je fais court.</p>
      {Object.entries(AIDES).map(([id, a]) => (
        <section key={id} className="aide-bloc" id={id}>
          <h2><span className="aide-img small" aria-hidden="true"><Icon name={a.icone} size={20} /></span>{a.titre}</h2>
          <ol className="aide-etapes">{a.etapes.map((e) => <li key={e}>{e}</li>)}</ol>
        </section>
      ))}
    </main>
  )
}

// Petit « ? » à côté d'un avantage (page abonnements) : l'explication s'ouvre juste dessous.
export function AvantageAide({ id, children }) {
  const [vu, setVu] = useState(false)
  if (!AVANTAGES[id]) return children
  return (
    <>
      {children}
      <button className="avantage-q" aria-expanded={vu} aria-label="C'est quoi ?" onClick={(e) => { e.stopPropagation(); setVu(!vu) }}>?</button>
      {vu && <small className="avantage-texte">{AVANTAGES[id]}</small>}
    </>
  )
}
