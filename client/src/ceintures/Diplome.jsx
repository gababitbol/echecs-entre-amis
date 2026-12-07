// Le diplôme de ceinture : une image faite dans le navigateur (canvas → PNG) + partage.
// Le lien public /diplome/<code> porte tout dans son code (nom, ceinture, date, numéro) : pas besoin de serveur.
import { useEffect, useRef, useState } from "react"
import { Link } from "../router.jsx"
import { CEINTURES, nomDuJoueur, changerNom, etatCeintures } from "./programme.js"

// couleurs lues dans tokens.css (--diplome-*)
const tok = (nom) => getComputedStyle(document.documentElement).getPropertyValue(`--diplome-${nom}`).trim()
export const codeDiplome = (d, nom) => btoa(unescape(encodeURIComponent(JSON.stringify({ p: nom, n: d.n, d: d.date, id: d.numero })))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
export function lireCode(code) {
  try { return JSON.parse(decodeURIComponent(escape(atob(code.replace(/-/g, "+").replace(/_/g, "/"))))) } catch { return null }
}
const dateFr = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })

// Dessine le diplôme (1080 × 1350, le format portrait d'Instagram)
export async function dessiner(canvas, { nom, n, date, numero }) {
  const c = CEINTURES.find((x) => x.n === n)
  const W = 1080, H = 1350
  canvas.width = W; canvas.height = H
  const x = canvas.getContext("2d")
  const fond = x.createLinearGradient(0, 0, 0, H)
  fond.addColorStop(0, tok("fond-haut")); fond.addColorStop(1, tok("fond-bas"))
  x.fillStyle = fond; x.fillRect(0, 0, W, H)
  x.strokeStyle = tok("or"); x.lineWidth = 14; x.strokeRect(40, 40, W - 80, H - 80)
  x.lineWidth = 3; x.strokeRect(70, 70, W - 140, H - 140)
  await document.fonts?.ready
  x.textAlign = "center"
  x.fillStyle = tok("or"); x.font = "800 44px Fraunces, Georgia, serif"; x.fillText("FOU DU ROI · ÉCOLE D'ÉCHECS", W / 2, 170)
  x.fillStyle = tok("texte"); x.font = "800 120px Fraunces, Georgia, serif"; x.fillText("DIPLÔME", W / 2, 320)
  // le Fou, fier de toi
  const img = new Image()
  img.src = "/brand/fou/fier.svg"
  await new Promise((ok) => { img.onload = ok; img.onerror = ok })
  x.save(); x.translate(W / 2, 520); x.rotate(-0.08); x.drawImage(img, -130, -130, 260, 260); x.restore()
  x.fillStyle = tok("texte-2"); x.font = "600 46px Inter, system-ui, sans-serif"; x.fillText("est décerné à", W / 2, 700)
  x.fillStyle = tok("texte"); x.font = "800 92px Fraunces, Georgia, serif"; x.fillText(nom || "Un champion", W / 2, 810, W - 200)
  x.fillStyle = tok("texte-2"); x.font = "600 46px Inter, system-ui, sans-serif"; x.fillText("pour l'obtention de la", W / 2, 900)
  // la ceinture
  x.fillStyle = tok(`ceinture-${n}`); x.strokeStyle = tok("or"); x.lineWidth = 4
  x.beginPath(); x.roundRect(190, 950, W - 380, 110, 55); x.fill(); x.stroke()
  x.fillStyle = n === 1 || n === 2 ? tok("fond-bas") : tok("texte"); x.font = "800 64px Fraunces, Georgia, serif"
  x.fillText(`CEINTURE ${c.nom.toUpperCase()}`, W / 2, 1027)
  x.fillStyle = tok("texte-2"); x.font = "600 40px Inter, system-ui, sans-serif"; x.fillText(dateFr(date), W / 2, 1160)
  x.fillStyle = tok("or"); x.font = "700 32px Inter, system-ui, sans-serif"; x.fillText(`N° ${numero}`, W / 2, 1230)
  // le sceau : le logo Fou du Roi, en bas à droite
  const sceau = new Image()
  sceau.src = "/brand/mark.svg"
  await new Promise((ok) => { sceau.onload = ok; sceau.onerror = ok })
  if (sceau.naturalWidth) { x.save(); x.translate(W - 190, H - 200); x.rotate(0.12); x.drawImage(sceau, -80, -80, 160, 160); x.restore() }
}

export default function Diplome({ n, diplome, nouveau }) {
  const c = CEINTURES.find((x) => x.n === n)
  const [nom, setNom] = useState(nomDuJoueur())
  const [png, setPng] = useState(null)
  const [copie, setCopie] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    let ok = true
    dessiner(ref.current, { nom, n, date: diplome.date, numero: diplome.numero }).then(() => { if (ok) setPng(ref.current.toDataURL("image/png")) })
    return () => { ok = false }
  }, [nom, n, diplome])
  const lien = `${location.origin}/diplome/${codeDiplome(diplome, nom)}`
  const message = `${nom || "J'ai"} ${nom ? "a obtenu" : "obtenu"} la ceinture ${c.nom.toLowerCase()} au Fou du Roi ! ${lien}`
  async function partagerImage() {
    const blob = await (await fetch(png)).blob()
    const file = new File([blob], `diplome-ceinture-${c.nom.toLowerCase()}.png`, { type: "image/png" })
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text: message }); return } catch { /* annulé */ } }
    const a = document.createElement("a"); a.href = png; a.download = file.name; a.click()
  }
  return (
    <main className="page tab-page diplome">
      <h1 className="page-title">{nouveau ? `Ceinture ${c.nom.toLowerCase()} ! ${c.emoji}` : `Diplôme · ceinture ${c.nom.toLowerCase()}`}</h1>
      <label className="label" htmlFor="nom-diplome">Le nom sur ton diplôme</label>
      <input id="nom-diplome" className="input wide" value={nom} maxLength={24} placeholder="Ton prénom ou ton pseudo" onChange={(e) => { setNom(e.target.value); changerNom(e.target.value) }} />
      <canvas ref={ref} className="diplome-canvas" role="img" aria-label={`Diplôme de la ceinture ${c.nom.toLowerCase()}${nom ? ` de ${nom}` : ""}, numéro ${diplome.numero}`} />
      <a className="btn whatsapp wide" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener">Partager sur WhatsApp</a>
      <button className="btn wide" onClick={partagerImage} disabled={!png}>Partager sur Instagram (image)</button>
      <button className="btn wide" onClick={() => navigator.clipboard?.writeText(lien).then(() => { setCopie(true); setTimeout(() => setCopie(false), 1800) })}>{copie ? "✓ Lien copié" : "Copier le lien"}</button>
      <Link to="/ceintures" className="btn ghost wide">Retour aux ceintures</Link>
    </main>
  )
}

// Page publique ouverte depuis le lien partagé
export function DiplomePublic({ code }) {
  const d = lireCode(code)
  const c = d && CEINTURES.find((x) => x.n === d.n)
  const ref = useRef(null)
  useEffect(() => { if (c) dessiner(ref.current, { nom: d.p, n: d.n, date: d.d, numero: d.id }) }, [code]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!c) return <main className="page tab-page"><h1 className="page-title">Diplôme introuvable</h1><Link to="/ceintures" className="btn primary wide">Découvrir les ceintures</Link></main>
  return (
    <main className="page tab-page diplome">
      <h1 className="page-title">{d.p || "Un joueur"} a obtenu la ceinture {c.nom.toLowerCase()} au Fou du Roi {c.emoji}</h1>
      <canvas ref={ref} className="diplome-canvas" role="img" aria-label={`Diplôme de la ceinture ${c.nom.toLowerCase()}, numéro ${d.id}`} />
      <p className="game-hint center">Diplôme n° {d.id} · {dateFr(d.d)}</p>
      <Link to="/ceintures" className="btn primary wide">Commence ta ceinture blanche</Link>
    </main>
  )
}

// Un diplôme déjà obtenu, revu depuis la page des ceintures
export function MonDiplome({ n }) {
  const d = etatCeintures().obtenues[n]
  if (!d) return <main className="page tab-page"><h1 className="page-title">Pas encore ce diplôme</h1><Link to="/ceintures" className="btn primary wide">Voir mes ceintures</Link></main>
  return <Diplome n={n} diplome={d} />
}
