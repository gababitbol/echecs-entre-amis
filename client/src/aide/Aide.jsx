import { useEffect, useState } from "react"
import Sheet from "../ui/Sheet.jsx"
import Icon from "../components/Icons.jsx"
import { navigate } from "../router.jsx"
import { AIDES, AVANTAGES, sujetDe } from "./textes.js"
import FouImg from "../fou/FouImg.jsx"

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* plein */ } }

// En haut de chaque écran : la barre « Comment ça marche » (1 phrase claire + « Voir en 3 étapes »).
// 1re et 2e visite d'un écran : barre ouverte. Ensuite : une toute petite pastille « Comment ça marche ? »
// qui ne s'ouvre que si on la touche. Fermer la barre = pastille tout de suite.
// Jamais pendant une partie, une leçon, un examen, ni dans le fil vidéo (sujetDe renvoie null ou "videos").
export default function AideEcran({ path }) {
  const sujet = sujetDe(path)
  const [ouvert, setOuvert] = useState(false)
  const [plie, setPlie] = useState(false)
  useEffect(() => {
    setOuvert(false)
    if (!sujet) return
    const visites = read("aideVisites", {})
    const n = (visites[sujet] ?? 0) + 1
    write("aideVisites", { ...visites, [sujet]: n })
    setPlie(read("aidePliee", []).includes(sujet) || n > 2)
  }, [sujet])
  if (!sujet || sujet === "videos") return null
  const a = AIDES[sujet]
  const plier = (v) => {
    setPlie(v)
    const l = read("aidePliee", []).filter((x) => x !== sujet)
    write("aidePliee", v ? [...l, sujet] : l)
  }
  return (
    <>
      {plie ? (
        <button className="comprendre plie" onClick={() => setPlie(false)} aria-expanded="false">
          Comment ça marche ?
        </button>
      ) : (
        <section className="comprendre" aria-label={`Comment ça marche : ${a.titre}`}>
          <FouImg humeur="encourageant" size={44} />
          <div className="comprendre-txt">
            <strong>Comment ça marche</strong>
            <p>{a.phrase}</p>
            <button className="btn small primary" onClick={() => setOuvert(true)}>Voir en 3 étapes</button>
          </div>
          <button className="comprendre-plier" onClick={() => plier(true)} aria-label="Replier l'explication" aria-expanded="true">
            <Icon name="up" size={18} />
          </button>
        </section>
      )}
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

// Un avantage pas évident (page abonnements) : son explication écrite en petit juste dessous (plus de « ? »).
export function AvantageAide({ id, children }) {
  if (!AVANTAGES[id]) return children
  return (
    <>
      {children}
      <small className="avantage-texte">{AVANTAGES[id]}</small>
    </>
  )
}
