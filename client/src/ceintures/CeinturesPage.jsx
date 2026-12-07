// « Mes ceintures » : ta ceinture, les 4 barrettes de la suivante, l'examen, et tout le programme.
import { useEffect, useState } from "react"
import { Link, navigate } from "../router.jsx"
import Paywall from "../components/Paywall.jsx"
import Sheet from "../ui/Sheet.jsx"
import { lessons } from "../lessons/index.js"
import { CEINTURES, barrettes, ceintureActuelle, etatCeintures, examen, leconTerminee } from "./programme.js"
import FouImg from "../fou/FouImg.jsx"

const nomLecon = (id) => lessons.find((l) => l.id === id)?.nom ?? id

export default function CeinturesPage() {
  const [, maj] = useState(0)
  const [mur, setMur] = useState(null)
  useEffect(() => { const on = () => maj((x) => x + 1); addEventListener("ceintures:change", on); return () => removeEventListener("ceintures:change", on) }, [])
  const etat = etatCeintures()
  const actuelle = ceintureActuelle(etat)
  const cur = CEINTURES.find((c) => c.n === actuelle)
  const next = CEINTURES.find((c) => c.n === actuelle + 1)
  const bar = next ? barrettes(next) : []
  const ex = next ? examen(next, etat) : null
  const reste = bar.filter((b) => !b.ok).length
  const prochaine = next && bar.find((b) => !b.ok)?.lecons.find((id) => !leconTerminee(id))
  // ce qu'il reste pour la suivante : les leçons pas encore faites de ses 4 modules, puis l'examen
  const lecRestantes = next ? new Set(bar.flatMap((b) => b.lecons).filter((id) => !leconTerminee(id))).size : 0
  return (
    <main className="page tab-page belts">
      <h1 className="page-title">Ceintures</h1>
      <p className="page-sub belt-sub">Ton niveau aux échecs, comme au judo.</p>
      {/* le chemin complet, de la blanche à la noire, avec TA position dessus */}
      <ol className="belt-path" aria-label="Le chemin des ceintures">
        {CEINTURES.map((c) => (
          <li key={c.n} className={`${c.n <= actuelle ? "got" : ""} ${c.n === actuelle + 1 ? "next" : ""}`} style={{ "--belt": `var(--belt-${c.n})` }}>
            <span className="belt-dot" aria-hidden="true" />
            <small>{c.nom}</small>
            {c.n === actuelle + 1 && <span className="belt-toi">{actuelle ? "Prochaine" : "Objectif"}</span>}
            <span className="sr-only">{c.n <= actuelle ? " (obtenue)" : c.n === actuelle + 1 ? " (prochaine)" : ""}</span>
          </li>
        ))}
      </ol>
      <section className="belt-hero" style={{ "--belt": `var(--belt-${Math.max(1, actuelle)})` }}>
        <span className={`belt-knot ${actuelle ? "" : "aucune"}`} aria-hidden="true" />
        <div>
          <small>Ta ceinture</small>
          <strong>{cur ? `${cur.nom} ${cur.emoji}` : "Pas encore de ceinture"}</strong>
          {next && <span className="belt-reste">Pour passer la {next.nom.toLowerCase()} : {lecRestantes ? `${lecRestantes} leçon${lecRestantes > 1 ? "s" : ""} + ` : ""}1 examen</span>}
        </div>
      </section>

      {next ? (
        <section className="belt-next">
          <p>Prochaine : <strong>ceinture {next.nom.toLowerCase()} {next.emoji}</strong></p>
          <p className="belt-themes">{next.themes}</p>
          {etat.conseillee >= next.n && <p className="belt-conseil">D'après l'analyse de tes parties, tu peux passer cet examen sans faire les leçons.</p>}
          <ol className="belt-barrettes" aria-label="Les 4 barrettes">
            {bar.map((b, i) => (
              <li key={i} className={b.ok ? "done" : ""}>
                <span className="barrette" aria-hidden="true" />
                <div>
                  <b>{b.nom}</b>
                  <small>{b.lecons.map((id) => <Link key={id} to={`/ecole/${id}`}>{leconTerminee(id) ? "✓ " : ""}{nomLecon(id)}</Link>).reduce((a, x, k) => (k ? [...a, " · ", x] : [x]), [])}</small>
                </div>
                <span className="sr-only">{b.ok ? "barrette gagnée" : `${b.faites} leçon${b.faites > 1 ? "s" : ""} sur ${b.lecons.length}`}</span>
              </li>
            ))}
          </ol>
          {reste === 1 && !ex.conseillee && <div className="analyse-fou"><FouImg humeur="encourageant" size={48} /><p>Plus qu'un module et tu peux passer l'examen de la ceinture {next.nom.toLowerCase()} !</p></div>}
          {!ex.offre ? (
            <button className="btn primary wide" onClick={() => setMur(next.n)}>Examen de la ceinture {next.nom.toLowerCase()} · Club</button>
          ) : ex.ouvert ? (
            <button className="btn primary wide" onClick={() => navigate(`/ceintures/examen/${next.n}`)}>Passer l'examen de la ceinture {next.nom.toLowerCase()}</button>
          ) : ex.attente ? (
            <p className="game-hint">Examen raté : tu pourras le repasser dans {Math.ceil(ex.attente / 3600000)} h.</p>
          ) : prochaine ? (
            <Link to={`/ecole/${prochaine}`} className="btn primary wide">Prochaine leçon : {nomLecon(prochaine)}</Link>
          ) : null}
          <p className="game-hint">Une barrette = toutes les leçons du module regardées, puis réussies une fois. Les 4 barrettes ouvrent l'examen.</p>
        </section>
      ) : (
        <p className="belt-next">Ceinture noire : tu as tout réussi. Respect.</p>
      )}

      {Object.values(etat.obtenues).length > 0 && (
        <>
          <h2 className="section-title">Mes diplômes</h2>
          <div className="belt-diplomes">
            {Object.values(etat.obtenues).sort((a, b) => a.n - b.n).map((d) => {
              const c = CEINTURES.find((x) => x.n === d.n)
              return <Link key={d.numero} to={`/ceintures/diplome/${d.n}`} className="btn wide">{c.emoji} Diplôme ceinture {c.nom.toLowerCase()}</Link>
            })}
          </div>
        </>
      )}

      <h2 className="section-title">Le programme</h2>
      <ol className="belt-list">
        {CEINTURES.map((c) => {
          const e = examen(c, etat)
          return (
            <li key={c.n} className={`${e.obtenue ? "got" : ""} ${e.offre ? "" : "locked"}`} style={{ "--belt": `var(--belt-${c.n})` }}>
              <span className="belt-swatch" aria-hidden="true" />
              <span className="belt-name">{c.nom}</span>
              <small>{c.themes}{!e.offre && " · Club"}{e.obtenue && " · obtenue ✓"}</small>
            </li>
          )
        })}
      </ol>
      <p className="belt-note">Blanche et jaune : gratuites, avec examen et diplôme. Orange à noire : dans le Club (le programme reste visible). Les positions d'examen viennent des leçons et de la base de puzzles de Lichess (domaine public).</p>
      {mur && (
        <Sheet onClose={() => setMur(null)}>
          <Paywall compact fonctionnalite="ceinturesMax" contexte={{ niveau: mur }} onLater={() => setMur(null)} />
        </Sheet>
      )}
    </main>
  )
}
