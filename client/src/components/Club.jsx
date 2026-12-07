import { useEffect, useRef, useState } from "react"
import { Link, navigate } from "../router.jsx"
import { OFFRES, FAMILLE, ESSAI_JOURS, COLONNES, COMPARAISON } from "../abonnements.config.js"
import { getAbonnement, choisirOffreTest, arreterAbonnement, offreActuelle, prix, parMoisSurAn, modeTest } from "../abonnement.js"
import { niceDay } from "../club.js"
import Sheet from "../ui/Sheet.jsx"
import { AvantageAide } from "../aide/Aide.jsx"

const economie = (o) => Math.round((1 - OFFRES[o].an / (OFFRES[o].mois * 12)) * 100)
const formule = (id) => (id === "famille" ? FAMILLE : OFFRES[id])

// Une case du tableau : ✓, ✗ ou la limite écrite en toutes lettres.
export function Case({ v }) {
  if (v === true) return <span className="cmp-yes" role="img" aria-label="Oui">✓</span>
  if (!v) return <span className="cmp-no" role="img" aria-label="Non">✗</span>
  return <span className="cmp-txt">{v}</span>
}

const PAYANTES = ["eleve", "club", "maitre"]
// Ce qu'une formule a de plus que celle d'avant (Élève → Gratuit, Club → Élève, Maître → Club).
export function enPlus(id) {
  const avant = COLONNES[COLONNES.indexOf(id) - 1] ?? "gratuit"
  return COMPARAISON.filter((r) => r.valeur(id) !== r.valeur(avant) && r.valeur(id)).map((r) => ({ ...r, v: r.valeur(id) }))
}

// Page Tarifs pensée pour l'iPhone : sélecteur Élève | Club | Maître, UNE grande carte (on la swipe
// pour changer de formule), Famille et le tableau complet dans des fenêtres du bas.
// Sur ordinateur : les 3 cartes côte à côte. Tout vient de abonnements.config.js.
export function ClubPage() {
  const params = new URLSearchParams(location.search)
  const [cycle, setCycle] = useState(params.get("cycle") === "mois" ? "mois" : "an")
  const voulue = params.get("offre")
  const abo = getAbonnement()
  const actuelle = offreActuelle()
  const [choisie, setChoisie] = useState(PAYANTES.includes(voulue) ? voulue : "club")
  const [fenetre, setFenetre] = useState(params.has("comparer") ? "comparer" : null) // "famille" | "comparer"
  const rail = useRef(null)

  // Le sélecteur fait défiler le rail ; le swipe du rail met à jour le sélecteur.
  function aller(id, doux = true) {
    setChoisie(id)
    const el = rail.current?.querySelector(`[data-offre="${id}"]`)
    if (el && rail.current.scrollWidth > rail.current.clientWidth + 4) rail.current.scrollTo({ left: el.offsetLeft - rail.current.offsetLeft, behavior: doux && !reduceMotion() ? "smooth" : "auto" })
  }
  useEffect(() => { aller(choisie, false) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  function onScroll() {
    const r = rail.current
    if (!r || r.scrollWidth <= r.clientWidth + 4) return
    const i = Math.round(r.scrollLeft / r.clientWidth)
    if (PAYANTES[i] && PAYANTES[i] !== choisie) setChoisie(PAYANTES[i])
  }

  if (abo && !voulue && !params.has("comparer")) return <ClubMember abo={abo} />

  return (
    <main className="page tab-page pricing">
      <button className="back-btn" onClick={() => (history.length > 1 ? history.back() : navigate("/"))}>← Retour</button>
      <h1 className="page-title">Choisis ta formule</h1>
      <p className="page-sub">Sans pub. Tu arrêtes en 1 clic.</p>

      <div className="offre-tabs" role="tablist" aria-label="Formules">
        {PAYANTES.map((id) => (
          <button key={id} role="tab" aria-selected={choisie === id} className={choisie === id ? "on" : ""} onClick={() => aller(id)}>
            {OFFRES[id].nom}
            {OFFRES[id].vedette && <span className="offre-tabs-badge">Le plus choisi</span>}
          </button>
        ))}
      </div>

      <div className="cycle-switch" role="radiogroup" aria-label="Paiement">
        <button role="radio" aria-checked={cycle === "mois"} className={cycle === "mois" ? "on" : ""} onClick={() => setCycle("mois")}>Mensuel</button>
        <button role="radio" aria-checked={cycle === "an"} className={cycle === "an" ? "on" : ""} onClick={() => setCycle("an")}>
          Annuel <span className="cycle-save">2 mois offerts</span>
        </button>
      </div>

      <div className="offre-rail" ref={rail} onScroll={onScroll}>
        {PAYANTES.map((id) => {
          const o = OFFRES[id]
          const montant = cycle === "an" ? o.an : o.mois
          const avant = COLONNES[COLONNES.indexOf(id) - 1]
          return (
            <section key={id} data-offre={id} className={`offre-carte ${o.vedette ? "star" : ""} ${choisie === id ? "on" : ""}`} aria-label={`Formule ${o.nom}`}>
              {o.vedette && <span className="offre-carte-badge desktop-only">Le plus choisi</span>}
              <h2>{o.nom}</h2>
              <p className="offre-prix"><strong>{prix(montant)}</strong> <span>{cycle === "an" ? "par an" : "par mois"}</span></p>
              <p className="offre-sous">{cycle === "an" ? `soit ${parMoisSurAn(id)} par mois · −${economie(id)} %` : `ou ${prix(o.an)} par an (2 mois offerts)`}</p>
              <p className="offre-plus">{avant === "gratuit" ? "Par rapport au gratuit :" : `Tout ${OFFRES[avant].nom}, et en plus :`}</p>
              <ul>
                {enPlus(id).slice(0, 6).map((r) => <li key={r.id}><AvantageAide id={r.aide}>{r.v === true ? r.label : <>{r.label} · <b>{r.v}</b></>}</AvantageAide></li>)}
              </ul>
              <ChoixBouton id={id} cycle={cycle} actuelle={actuelle} />
            </section>
          )
        })}
      </div>
      <div className="offre-points" aria-hidden="true">{PAYANTES.map((id) => <i key={id} className={choisie === id ? "on" : ""} />)}</div>

      <button className="famille-band" onClick={() => setFenetre("famille")}>
        <span><strong>Famille</strong> · {FAMILLE.enfants} enfants · {prix(FAMILLE.an)} par an</span>
        <span aria-hidden="true">›</span>
      </button>

      <p className="gratuit-ligne">
        Ou reste en gratuit : {COMPARAISON.filter((r) => r.valeur("gratuit")).slice(0, 2).map((r) => `${r.label.toLowerCase()} ${r.valeur("gratuit") === true ? "" : r.valeur("gratuit")}`.trim()).join(", ")}.
      </p>

      <button className="btn wide" onClick={() => setFenetre("comparer")}>Comparer toutes les formules</button>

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

      {fenetre === "famille" && (
        <Sheet label="Formule Famille" onClose={() => setFenetre(null)}>
          <div className="sheet-body famille-sheet">
            <p className="sheet-title">Famille · {prix(FAMILLE.an)} par an</p>
            <p>{FAMILLE.enfants} profils enfants, chacun avec tout le {OFFRES[FAMILLE.comme].nom}, et un espace parents pour suivre leurs progrès.</p>
            <ul><li>Tout le {OFFRES[FAMILLE.comme].nom} pour chaque enfant</li>{COMPARAISON.filter((r) => r.valeur("famille") && r.valeur("famille") !== r.valeur(FAMILLE.comme)).map((r) => <li key={r.id}>{r.label}</li>)}</ul>
            <button className="btn wide" disabled>Bientôt disponible</button>
          </div>
        </Sheet>
      )}
      {fenetre === "comparer" && (
        <Sheet label="Comparer toutes les formules" onClose={() => setFenetre(null)}>
          <div className="sheet-body">
            <p className="sheet-title">Comparer toutes les formules</p>
            <table className="cmp3">
              <thead>
                <tr><th scope="col"><span className="sr-only">Avantage</span></th>{PAYANTES.map((id) => <th key={id} scope="col" className={OFFRES[id].vedette ? "star" : ""}>{OFFRES[id].nom}</th>)}</tr>
              </thead>
              <tbody>
                {COMPARAISON.filter((r) => PAYANTES.some((id) => r.valeur(id))).map((r) => (
                  <tr key={r.id}><th scope="row"><AvantageAide id={r.aide}>{r.label}</AvantageAide></th>{PAYANTES.map((id) => <td key={id} className={OFFRES[id].vedette ? "star" : ""}><Case v={r.valeur(id)} /></td>)}</tr>
                ))}
              </tbody>
            </table>
            <p className="gratuit-ligne">Gratuit : {COMPARAISON.filter((r) => r.valeur("gratuit")).map((r) => `${r.label.toLowerCase()}${r.valeur("gratuit") === true ? "" : ` (${r.valeur("gratuit")})`}`).join(", ")}.</p>
          </div>
        </Sheet>
      )}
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
  if (!modeTest()) {
    // Site public : le paiement n'est pas encore ouvert (le mode test est caché, voir abonnement.js)
    return (
      <main className="page tab-page club-page">
        <button className="back-btn" onClick={() => navigate(`/club?offre=${id}&cycle=${cycle}`)}>← Les formules</button>
        <h1 className="page-title">Bientôt disponible</h1>
        <p className="page-sub">Les abonnements {o.nom} ouvrent très bientôt. En attendant, profite des vidéos gratuites du jour.</p>
        <Link to="/" className="cta-friend">Regarder les vidéos</Link>
      </main>
    )
  }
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
