import { useEffect, useState } from "react"
import { navigate } from "../router.jsx"
import { accountsReady, getUser, signIn, signUp, resetPassword, setNewPassword, signOut, signInWithGoogle } from "../account.js"
import { FouEmpty } from "./Tabs.jsx"

// Re-rendu quand on se connecte / se déconnecte
export function useUser() {
  const [user, setUser] = useState(getUser)
  useEffect(() => {
    const on = () => setUser(getUser())
    window.addEventListener("account:change", on)
    return () => window.removeEventListener("account:change", on)
  }, [])
  return user
}

// Créer un compte / se connecter
export default function AccountPage() {
  const user = useUser()
  const params = new URLSearchParams(location.search)
  const [tab, setTab] = useState(params.get("mode") === "creer" ? "creer" : "connexion")
  const [pseudo, setPseudo] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [info, setInfo] = useState(null)

  if (!accountsReady) {
    return (
      <main className="page tab-page">
        <button className="back-btn" onClick={() => navigate("/moi")}>← Moi</button>
        <h1 className="page-title">Mon compte</h1>
        <FouEmpty title="Les comptes arrivent très bientôt" text="Ta progression est déjà gardée sur ce téléphone. Bientôt, un compte la gardera sur tous tes appareils." />
      </main>
    )
  }

  if (params.get("nouveau") === "1" && user) return <NewPassword />

  if (user) {
    return (
      <main className="page tab-page">
        <button className="back-btn" onClick={() => navigate("/moi")}>← Moi</button>
        <h1 className="page-title">Mon compte</h1>
        <AccountCard user={user} />
        <p className="page-sub">Ta progression, ton carnet et tes « j'aime » sont sauvegardés sur ton compte.</p>
        <button className="btn ghost wide" onClick={() => signOut().then(() => navigate("/moi"))}>Se déconnecter</button>
      </main>
    )
  }

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setInfo(null)
    const r = tab === "creer" ? await signUp({ pseudo: pseudo.trim(), email: email.trim(), password }) : await signIn({ email: email.trim(), password })
    setBusy(false)
    if (r.error) setError(r.error)
    else if (r.confirm) setInfo(`Presque fini ! On t'a envoyé un e-mail à ${email.trim()}. Clique sur le lien dedans pour activer ton compte.`)
    else navigate("/moi")
  }

  async function forgot() {
    if (!email.trim()) { setError("Écris d'abord ton e-mail ci-dessus."); return }
    setBusy(true)
    const r = await resetPassword(email.trim())
    setBusy(false)
    if (r.error) setError(r.error)
    else setInfo("Si un compte existe avec cet e-mail, tu vas recevoir un lien pour choisir un nouveau mot de passe.")
  }

  return (
    <main className="page tab-page">
      <button className="back-btn" onClick={() => navigate("/moi")}>← Moi</button>
      <h1 className="page-title">{tab === "creer" ? "Créer mon compte" : "Se connecter"}</h1>
      <p className="page-sub">Garde tes cartes et ta progression sur tous tes appareils.</p>
      <button className="btn-google" style={{ width: "100%", marginBottom: 14 }} onClick={async () => { const r = await signInWithGoogle(); if (r.error) setError(r.error) }}>
        <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        Continuer avec Google
      </button>
      <p className="me-note" style={{ marginBottom: 14 }}>ou avec ton e-mail</p>
      <div className="auth-tabs" role="tablist">
        <button role="tab" aria-selected={tab === "connexion"} className={tab === "connexion" ? "on" : ""} onClick={() => { setTab("connexion"); setError(null) }}>Se connecter</button>
        <button role="tab" aria-selected={tab === "creer"} className={tab === "creer" ? "on" : ""} onClick={() => { setTab("creer"); setError(null) }}>Créer un compte</button>
      </div>
      {info ? (
        <p className="auth-ok">{info}</p>
      ) : (
        <form className="auth-form" onSubmit={submit}>
          {tab === "creer" && (
            <label>Pseudo
              <input value={pseudo} onChange={(e) => setPseudo(e.target.value)} required maxLength={30} autoComplete="nickname" placeholder="Ex. : RoiDesPieges" />
            </label>
          )}
          <label>E-mail
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" inputMode="email" />
          </label>
          <label>Mot de passe
            <input type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8}
              autoComplete={tab === "creer" ? "new-password" : "current-password"} />
            <span className="hint">{tab === "creer" ? "8 caractères minimum." : ""} <button type="button" className="link-btn" onClick={() => setShow((s) => !s)}>{show ? "Cacher" : "Afficher"} le mot de passe</button></span>
          </label>
          {error && <p className="error">{error}</p>}
          <button className="cta-friend robot-go" disabled={busy}>{busy ? "Un instant…" : tab === "creer" ? "Créer mon compte" : "Se connecter"}</button>
          {tab === "connexion" && <button type="button" className="link-btn" onClick={forgot}>Mot de passe oublié ?</button>}
        </form>
      )}
    </main>
  )
}

function NewPassword() {
  const [password, setPassword] = useState("")
  const [error, setError] = useState(null)
  const [done, setDone] = useState(false)
  async function submit(e) {
    e.preventDefault()
    const r = await setNewPassword(password)
    if (r.error) setError(r.error)
    else setDone(true)
  }
  return (
    <main className="page tab-page">
      <h1 className="page-title">Nouveau mot de passe</h1>
      {done ? (
        <>
          <p className="auth-ok">C'est changé. Tu es connecté.</p>
          <button className="cta-friend robot-go" onClick={() => navigate("/moi")}>Continuer</button>
        </>
      ) : (
        <form className="auth-form" onSubmit={submit}>
          <label>Choisis un nouveau mot de passe
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" />
          </label>
          {error && <p className="error">{error}</p>}
          <button className="cta-friend robot-go">Enregistrer</button>
        </form>
      )}
    </main>
  )
}

export function AccountCard({ user, onClick }) {
  return (
    <div className="account-card" onClick={onClick} role={onClick ? "button" : undefined}>
      <span className="avatar-big" aria-hidden="true">{(user.pseudo || "?")[0].toUpperCase()}</span>
      <span><strong>{user.pseudo}</strong><small>{user.email}</small></span>
    </div>
  )
}
