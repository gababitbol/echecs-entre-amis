import { useEffect, useState } from "react"
import {
  Avatar, Badge, Button, Card, CodeInput, EmptyState, ErrorState, IconButton, Modal,
  ProgressBar, ProgressRing, Sheet, Skeleton, Tabs, toast,
} from "./index.js"
import Icon from "../components/Icons.jsx"
import Paywall from "../components/Paywall.jsx"
import { getThemeChoice, setThemeChoice } from "./theme.js"
import "./design.css"

// Page cachée /design : tous les tokens et tous les composants, dans tous leurs états.
// Chargée à la demande, en noindex, hors sitemap et hors barre d'onglets.

const COLORS = [
  "--bg", "--bg-2", "--surface-1", "--surface-2", "--border", "--border-strong",
  "--text", "--text-2", "--text-3", "--text-strong",
  "--accent", "--accent-strong", "--on-accent",
  "--success", "--success-text", "--error", "--error-text", "--warning", "--info", "--gold",
  "--sq-light", "--sq-dark", "--sq-last", "--sq-selected", "--sq-good", "--sq-good-strong", "--sq-bad", "--sq-hint",
  "--sq-check-1", "--sq-check-ring", "--arrow", "--arrow-hint", "--piece-white", "--piece-black",
  "--overlay", "--tabbar-bg", "--clock-bg", "--clock-on-bg",
  "--belt-1", "--belt-2", "--belt-3", "--belt-4", "--belt-5", "--belt-6", "--belt-7",
]
// Mouvement : chaque durée anime une barre au survol (désactivé si « réduire les animations »)
const MOTION = [["--dur-fast", "Rapide (appui, survol)"], ["--dur-normal", "Normal (fenêtres)"], ["--dur-slow", "Lent (grands changements)"], ["--dur-autonext", "Vidéo suivante"]]
const EASES = ["--ease-out", "--ease-spring"]
const TEXT = [["--text-giant", "Géant"], ["--text-title", "Titre"], ["--text-subtitle", "Sous-titre"], ["--text-body", "Texte courant"], ["--text-small", "Étiquette, aide"]]
const SPACES = [1, 2, 3, 4, 5, 6, 7]
const RADII = ["--radius-xs", "--radius-sm", "--radius-md", "--radius-lg", "--radius-pill"]
const SHADOWS = ["--shadow-1", "--shadow-2", "--shadow-3", "--shadow-up"]

function Section({ title, children }) {
  return (
    <section className="ds-section">
      <h2 className="ds-h2">{title}</h2>
      {children}
    </section>
  )
}

export default function DesignPage() {
  const [theme, setTheme] = useState(getThemeChoice())
  const [tab, setTab] = useState("a")
  const [code, setCode] = useState("")
  const [done, setDone] = useState(null)
  const [sheet, setSheet] = useState(false)
  const [modal, setModal] = useState(false)

  useEffect(() => {
    const meta = document.createElement("meta")
    meta.name = "robots"
    meta.content = "noindex"
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  const pickTheme = (t) => { setTheme(t); setThemeChoice(t) }

  return (
    <main className="page tab-page ds">
      <h1 className="page-title">Système de design</h1>
      <p className="ds-lead">Page interne. Tout le look du site vient d'ici.</p>

      <Section title="Thème">
        <Tabs label="Thème" value={theme} onChange={pickTheme} items={[{ id: "dark", label: "Sombre" }, { id: "light", label: "Clair" }, { id: "system", label: "Téléphone" }]} />
      </Section>

      <Section title="Couleurs">
        <div className="ds-swatches">
          {COLORS.map((c) => (
            <div key={c} className="ds-swatch">
              <span style={{ background: `var(${c})` }} />
              <code>{c}</code>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typographie">
        {TEXT.map(([v, label]) => (
          <p key={v} className="ds-type" style={{ fontSize: `var(${v})` }}>
            <span className={v === "--text-body" || v === "--text-small" ? "" : "ds-brand"}>{label}</span> <code>{v}</code>
          </p>
        ))}
        <p className="num ds-type">12:05 · 3/10 <code>.num</code></p>
      </Section>

      <Section title="Espacements">
        {SPACES.map((n) => (
          <div key={n} className="ds-space"><span style={{ width: `var(--space-${n})` }} /><code>--space-{n}</code></div>
        ))}
      </Section>

      <Section title="Arrondis et ombres">
        <div className="ds-boxes">
          {RADII.map((r) => <div key={r} className="ds-box" style={{ borderRadius: `var(${r})` }}><code>{r}</code></div>)}
          {SHADOWS.map((s) => <div key={s} className="ds-box" style={{ boxShadow: `var(${s})` }}><code>{s}</code></div>)}
        </div>
      </Section>

      <Section title="Mouvement">
        <p className="ds-muted">Survole une ligne : la barre se remplit à la durée du jeton.</p>
        <div className="ds-stack">
          {MOTION.map(([v, label]) => (
            <div key={v} className="ds-motion" style={{ "--d": `var(${v})` }}><code>{v}</code><small>{label}</small><span /></div>
          ))}
          {EASES.map((e) => <div key={e} className="ds-motion" style={{ "--d": "var(--dur-slow)", "--e": `var(${e})` }}><code>{e}</code><small>courbe</small><span /></div>)}
        </div>
      </Section>

      <Section title="États des composants">
        <p className="ds-muted">Repos · survol · appuyé · focus clavier · désactivé · chargement. (Survol et appui : forcés ici par une classe.)</p>
        <div className="ds-states">
          {["primary", "secondary", "ghost"].map((v) => (
            <div key={v} className="ds-row">
              <code className="ds-state-name">{v}</code>
              <Button variant={v}>Repos</Button>
              <Button variant={v} className="is-hover">Survol</Button>
              <Button variant={v} className="is-active">Appuyé</Button>
              <Button variant={v} className="is-focus">Focus</Button>
              <Button variant={v} disabled>Désactivé</Button>
              <Button variant={v} loading>Chargement</Button>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Mur payant">
        <div className="ds-row" style={{ alignItems: "flex-start" }}>
          <Paywall fonctionnalite="videosParJour" onLater={() => {}} />
          <Paywall compact fonctionnalite="niveauFouMax" contexte={{ niveau: 4 }} onLater={() => {}} />
        </div>
      </Section>

      <Section title="Boutons">
        <div className="ds-row">
          <Button variant="primary">Principal</Button>
          <Button>Secondaire</Button>
          <Button variant="ghost">Discret</Button>
          <Button variant="danger">Danger</Button>
        </div>
        <div className="ds-row">
          <Button variant="primary" loading>Chargement</Button>
          <Button variant="primary" disabled>Désactivé</Button>
          <Button icon={<Icon name="play" size={18} />}>Avec icône</Button>
        </div>
        <Button variant="primary" wide>Bouton pleine largeur</Button>
        <div className="ds-row">
          <IconButton label="Partager"><Icon name="share" size={20} /></IconButton>
          <IconButton label="Réglages"><Icon name="gear" size={20} /></IconButton>
          <IconButton label="Désactivé" disabled><Icon name="plus" size={20} /></IconButton>
        </div>
      </Section>

      <Section title="Cartes">
        <div className="ds-stack">
          <Card><strong>Carte simple</strong><p className="ds-muted">Une surface pour regrouper du contenu.</p></Card>
          <Card onClick={() => toast("Carte touchée")}><strong>Carte cliquable</strong><p className="ds-muted">C'est un vrai bouton.</p></Card>
        </div>
      </Section>

      <Section title="Badges">
        <div className="ds-row">
          <Badge>Neutre</Badge>
          <Badge variant="accent">Nouveau</Badge>
          <Badge variant="gold">Ceinture</Badge>
          <Badge variant="danger">Erreur</Badge>
        </div>
      </Section>

      <Section title="Onglets">
        <Tabs label="Exemple" value={tab} onChange={setTab} items={[{ id: "a", label: "Leçons" }, { id: "b", label: "Pièges" }, { id: "c", label: "Finales" }]} />
      </Section>

      <Section title="Progression">
        <ProgressBar value={0.62} label="Progression" />
        <div className="ds-row">
          <ProgressRing value={0.25} label="25 %">1/4</ProgressRing>
          <ProgressRing value={0.75} size={64} label="75 %">75%</ProgressRing>
        </div>
      </Section>

      <Section title="Code d'une salle">
        <CodeInput value={code} onChange={(v) => { setCode(v); setDone(null) }} onComplete={(v) => setDone(v)} />
        {done && <p className="ds-muted">Code validé au 4e chiffre : {done}</p>}
      </Section>

      <Section title="Chargement">
        <div className="ds-stack">
          <Skeleton height={140} radius="var(--radius-md)" />
          <Skeleton width="70%" />
          <Skeleton width="40%" />
        </div>
      </Section>

      <Section title="Avatar">
        <div className="ds-row">
          {[1, 2, 3, 5, 7].map((b) => <Avatar key={b} name="Gabriel" belt={b} />)}
        </div>
      </Section>

      <Section title="États">
        <EmptyState title="Rien ici pour l'instant" text="Regarde une vidéo pour commencer." action={<Button variant="primary">Regarder une vidéo</Button>} />
        <ErrorState onRetry={() => toast("On réessaie…")} />
      </Section>

      <Section title="Fenêtres et messages">
        <div className="ds-row">
          <Button onClick={() => setSheet(true)}>Ouvrir le bas</Button>
          <Button onClick={() => setModal(true)}>Ouvrir une fenêtre</Button>
          <Button onClick={() => toast("Lien copié")}>Afficher un message</Button>
        </div>
      </Section>

      {sheet && (
        <Sheet label="Exemple" onClose={() => setSheet(false)}>
          <p className="sheet-title">Fenêtre du bas</p>
          <button className="sheet-item" onClick={() => setSheet(false)}><span aria-hidden="true"><Icon name="undo" size={22} /></span>Fermer</button>
        </Sheet>
      )}
      {modal && (
        <Modal title="Une fenêtre" onClose={() => setModal(false)} actions={<Button variant="primary" onClick={() => setModal(false)}>OK</Button>}>
          <p>Échap ou le fond la ferment aussi.</p>
        </Modal>
      )}
    </main>
  )
}
