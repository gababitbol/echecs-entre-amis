import { useEffect, useRef, useState } from "react"
import { Link, navigate } from "../router.jsx"
import { OFFRES, FAMILLE, ESSAI_JOURS, COLONNES, COMPARAISON } from "../abonnements.config.js"
import { getAbonnement, choisirOffreTest, arreterAbonnement, offreActuelle, prix, parMoisSurAn } from "../abonnement.js"
import { niceDay } from "../club.js"

const economie = (o) => Math.round((1 - OFFRES[o].an / (OFFRES[o].mois * 12)) * 100)
const formule = (id) => (id === "famille" ? FAMILLE : OFFRES[id])

// Une case du tableau : ✓, ✗ ou la limite écrite en toutes lettres.
export function Case({ v }) {
  if (v === true) return <span className="cmp-yes" role="img" aria-label="Oui">✓</span>
  if (!v) return <span className="cmp-no" role="img" aria-label="Non">✗</span>
  return <span className="cmp-txt">{v}</span>
}

// Page Tarifs (style « Fou-du-Roi-Abonnements ») : les formules en cercles (Club au centre, plus gros),
// puis le tableau de comparaison. Tout vient de abonnements.config.js (COLONNES, COMPARAISON, OFFRES).
export function ClubPage() {
  const params = new URLSearchParams(location.search)
  const [cycle, setCycle] = useState(params.get("cycle") === "mois" ? "mois" : "an")
  const voulue = params.get("offre")
  const abo = getAbonnement()
  const actuelle = offreActuelle()
  const [choisie, setChoisie] = useState(COLONNES.includes(voulue) && voulue !== "gratuit" ? voulue : "club")
  const scroller = useRef(null)
  const table = useRef(null)
  const vue = useRef(false)

  // Toucher un cercle : on descend au tableau et on fait défiler jusqu'à sa colonne.
  function montrer(id, defiler = true) {
    setChoisie(id)
    const box = scroller.current
    const th = box?.querySelector(`[data-col="${id}"]`)
    if (!th) return
    const fixe = box.querySelector("th.cmp-label")?.offsetWidth ?? 0
    const left = th.offsetLeft - fixe - (box.clientWidth - fixe - th.offsetWidth) / 2
    box.scrollTo({ left: Math.max(0, left), behavior: reduceMotion() ? "auto" : "smooth" })
    if (defiler) table.current?.scrollIntoView({ block: "start", behavior: reduceMotion() ? "auto" : "smooth" })
  }
  useEffect(() => { if (!vue.current) { vue.current = true; montrer(choisie, false) } }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (abo && !voulue && !params.has("comparer")) return <ClubMember abo={abo} />
  const montant = (id) => (id === "gratuit" ? 0 : id === "famille" || cycle === "an" ? formule(id).an : formule(id).mois)
  const periode = (id) => (id === "gratuit" ? "pour toujours" : id === "famille" || cycle === "an" ? "par an" : "par mois")
  const o = formule(choisie)

  return (
    <main className="page tab-page pricing">
      <button className="back-btn" onClick={() => (history.length > 1 ? history.back() : navigate("/"))}>← Retour</button>
      <h1 className="page-title">Choisis ta formule</h1>
      <p className="page-sub">Sans pub, jamais. Tu peux arrêter en 1 clic.</p>

      <div className="cycle-switch" role="radiogroup" aria-label="Paiement">
        <button role="radio" aria-checked={cycle === "mois"} className={cycle === "mois" ? "on" : ""} onClick={() => setCycle("mois")}>Mensuel</button>
        <button role="radio" aria-checked={cycle === "an"} className={cycle === "an" ? "on" : ""} onClick={() => setCycle("an")}>
          Annuel <span className="cycle-save">2 mois offerts</span>
        </button>
      </div>

      <div className="formules" role="list">
        {COLONNES.map((id) => {
          const f = formule(id)
          return (
            <div role="listitem" key={id} className={`formule ${f.vedette ? "star" : ""} ${choisie === id ? "sel" : ""}`}>
              {f.vedette && <span className="formule-badge">Le plus choisi</span>}
              <button className="formule-rond" aria-pressed={choisie === id} onClick={() => montrer(id)}
                aria-label={`${f.nom} : ${prix(montant(id))} ${periode(id)}. Voir dans le tableau`}>
                <strong>{prix(montant(id))}</strong>
                <small>{id === "gratuit" ? "" : periode(id) === "par an" ? "/an" : "/mois"}</small>
              </button>
              <span className="formule-nom">{f.nom}</span>
              {actuelle === id && <span className="formule-moi">Ta formule</span>}
            </div>
          )
        })}
      </div>

      <section className="formule-choix" aria-live="polite">
        <div>
          <strong>{o.nom} · {prix(montant(choisie))} {periode(choisie)}</strong>
          <small>
            {choisie === "famille" ? `${FAMILLE.enfants} enfants, tout le Club, et l'espace parents.`
              : cycle === "an" ? `soit ${parMoisSurAn(choisie)} par mois · −${economie(choisie)} %` : `ou ${prix(o.an)} par an`}
          </small>
        </div>
        <ChoixBouton id={choisie} cycle={cycle} actuelle={actuelle} />
      </section>

      <h2 className="cmp-title" ref={table}>Tout comparer</h2>
      <div className="cmp-scroll" ref={scroller} tabIndex={0} aria-label="Tableau de comparaison, défile sur le côté">
        <table className="cmp">
          <thead>
            <tr>
              <th className="cmp-label" scope="col"><span className="sr-only">Avantage</span></th>
              {COLONNES.map((id) => (
                <th key={id} scope="col" data-col={id} className={`${formule(id).vedette ? "star" : ""} ${choisie === id ? "sel" : ""}`}>
                  <button onClick={() => montrer(id, false)} aria-pressed={choisie === id}>{formule(id).nom}</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COMPARAISON.map((r) => (
              <tr key={r.id}>
                <th className="cmp-label" scope="row">{r.label}</th>
                {COLONNES.map((id) => (
                  <td key={id} className={`${formule(id).vedette ? "star" : ""} ${choisie === id ? "sel" : ""}`}><Case v={r.valeur(id)} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="pricing-fine">Annulable en 1 clic, à tout moment.</p>

      <section className="faq" aria-label="Questions fréquentes">
        <details>
          <summary>Comment annuler ?</summary>
          <p>Dans Moi → Mon abonnement → Gérer mon abonnement, un seul bouton. Tu gardes l'accès jusqu'à la fin de la période payée, et ta progression reste à toi.</p>
        </details>
        <details>
          <summary>Ça marche sur téléphone ?</summary>
          <p>Oui, Fou du Roi est fait pour le téléphone. Tu peux même l'ajouter à ton écran d'accueil comme une appli.</p>
        </details>
        <details>
          <summary>C'est quoi une ceinture ?</summary>
          <p>Comme au judo : blanche, jaune, orange… jusqu'à la noire. Chaque leçon et chaque carte du carnet te rapproche de la suivante. Dans le Club, chaque ceinture se passe avec un examen et un diplôme.</p>
        </details>
      </section>

      <div className="pricing-fou">
        <img src="/brand/mark.svg" alt="" width="56" height="56" />
        <p>« Un Fou qui avance en diagonale ne recule jamais. Sauf pour annuler en 1 clic. »</p>
      </div>
    </main>
  )
}

function ChoixBouton({ id, cycle, actuelle }) {
  if (id === actuelle) return <button className="btn" disabled>Ta formule</button>
  if (id === "gratuit") return <button className="btn" onClick={() => navigate("/")}>Rester en gratuit</button>
  if (id === "famille") return <button className="btn" disabled title="Bientôt">Bientôt</button>
  const o = OFFRES[id]
  return (
    <button className={`btn ${o.vedette ? "primary" : ""}`} onClick={() => navigate(`/club/paiement?offre=${id}&cycle=${cycle}`)}>
      {o.essai ? `Essayer ${ESSAI_JOURS} jours gratuits` : `Choisir ${o.nom}`}
    </button>
  )
}

const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches

// Paiement : en « mode test » tant que Stripe n'est pas branché.
// Aucune carte demandée, aucun argent prélevé : le bouton active simplement l'offre.
export function CheckoutPage() {
  const params = new URLSearchParams(location.search)
  const id = OFFRES[params.get("offre")] && params.get("offre") !== "gratuit" ? params.get("offre") : "club"
  const cycle = params.get("cycle") === "mois" || params.get("plan") === "mois" ? "mois" : "an"
  const o = OFFRES[id]
  const montant = cycle === "an" ? o.an : o.mois
  const [done, setDone] = useState(false)
  if (done) {
    return (
      <main className="page tab-page">
        <div className="club-on">
          <span className="big-check" aria-hidden="true">✓</span>
          <h1 className="page-title">Bienvenue, {o.nom} !</h1>
          <p className="page-sub">Tout ce qui va avec ta formule est débloqué. Bon swipe.</p>
          <button className="cta-friend robot-go" onClick={() => navigate("/")}>Regarder les vidéos</button>
        </div>
      </main>
    )
  }
  return (
    <main className="page tab-page club-page">
      <button className="back-btn" onClick={() => navigate(`/club?offre=${id}&cycle=${cycle}`)}>← Les formules</button>
      <h1 className="page-title">Ton abonnement</h1>
      <div className="test-banner">
        <strong>Mode test.</strong> Le vrai paiement n'est pas encore branché : aucune carte n'est demandée et aucun argent n'est prélevé.
      </div>
      <div className="checkout-box">
        <div className="checkout-line"><span>{o.nom} · {cycle === "an" ? "Annuel" : "Mensuel"}</span><span>{prix(montant)}</span></div>
        {o.essai && <div className="checkout-line"><span>{ESSAI_JOURS} jours d'essai</span><span>0 €</span></div>}
        <div className="checkout-line total"><span>À payer aujourd'hui</span><span>{o.essai ? "0 €" : `${prix(montant)} (test : 0 €)`}</span></div>
      </div>
      <button className="cta-friend robot-go" onClick={() => { choisirOffreTest(id, cycle); setDone(true) }}>
        Activer {o.nom} (test)
      </button>
      <p className="game-hint center" style={{ marginTop: "var(--space-3)" }}>
        {o.essai ? `Ensuite ${prix(montant)} ${cycle === "an" ? "par an" : "par mois"}, sauf si tu arrêtes avant.` : "Annulable en 1 clic, à tout moment."}
      </p>
    </main>
  )
}

function ClubMember({ abo }) {
  const [confirm, setConfirm] = useState(false)
  const o = OFFRES[abo.id] ?? OFFRES.club
  const montant = abo.cycle === "an" ? o.an : o.mois
  return (
    <main className="page tab-page club-page">
      <button className="back-btn" onClick={() => navigate("/moi")}>← Moi</button>
      <h1 className="page-title">Ton abonnement</h1>
      <div className="checkout-box">
        <div className="checkout-line"><span>Formule</span><span>{o.nom} · {prix(montant)} {abo.cycle === "an" ? "par an" : "par mois"}</span></div>
        <div className="checkout-line"><span>Depuis le</span><span>{niceDay(abo.since)}</span></div>
        {abo.trialEnds && <div className="checkout-line"><span>Essai gratuit jusqu'au</span><span>{niceDay(abo.trialEnds)}</span></div>}
        {abo.test && <div className="checkout-line"><span>Mode</span><span>test (sans paiement)</span></div>}
      </div>
      <Link to={`/club?offre=${abo.id}&comparer`} className="btn wide">Comparer les formules</Link>
      <Link to="/" className="cta-friend">Regarder les vidéos</Link>
      {!confirm ? (
        <button className="btn ghost wide" onClick={() => setConfirm(true)}>Arrêter mon abonnement</button>
      ) : (
        <div className="game-banner">
          <span>Arrêter {o.nom} ? Ta progression est gardée ; tu reviens aux vidéos gratuites du jour.</span>
          <button className="btn small" onClick={() => { arreterAbonnement(); navigate("/moi") }}>Oui, arrêter</button>
          <button className="btn primary small" onClick={() => setConfirm(false)}>Non</button>
        </div>
      )}
    </main>
  )
}
