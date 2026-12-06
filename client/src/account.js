// Comptes (e-mail + mot de passe) avec Supabase : la progression, le carnet de pièges,
// les « j'aime » et le niveau battu contre le Fou suivent la personne sur tous ses appareils.
// Réglage au build : VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY (clé publique, faite pour le navigateur).
// La table et ses règles de sécurité : supabase/schema.sql.
const URL = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
export const accountsReady = !!(URL && KEY)

let clientPromise = null
function sb() {
  if (!accountsReady) return null
  clientPromise ??= import("@supabase/supabase-js").then(({ createClient }) => createClient(URL, KEY))
  return clientPromise
}

const SYNCED = ["lessonProgress", "trapBook", "likes", "robotBest", "activityDays"]
const changed = () => window.dispatchEvent(new Event("account:change"))

let current = null // { id, email, pseudo }
export const getUser = () => current

const FR = {
  "Invalid login credentials": "E-mail ou mot de passe incorrect.",
  "User already registered": "Un compte existe déjà avec cet e-mail. Connecte-toi.",
  "Email not confirmed": "Confirme d'abord ton e-mail (regarde ta boîte de réception).",
  "Password should be at least 6 characters": "Le mot de passe doit faire au moins 8 caractères.",
}
const fr = (e) => FR[e?.message] ?? (e?.message?.includes("rate limit") ? "Trop d'essais. Réessaie dans quelques minutes." : "Ça n'a pas marché. Vérifie ta connexion et réessaie.")

function readLocal(k) { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }
function writeLocal(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* rien */ } }

// Fusion douce : on ne perd jamais une progression, d'un appareil ou de l'autre.
function merge(key, a, b) {
  if (a == null) return b
  if (b == null) return a
  if (key === "robotBest") return Math.max(a, b)
  if (Array.isArray(a) && Array.isArray(b)) return [...new Set([...a, ...b])]
  if (key === "trapBook") {
    const out = { ...b }
    for (const [id, e] of Object.entries(a)) if (!out[id] || (e.wins ?? 0) > (out[id].wins ?? 0)) out[id] = e
    return out
  }
  if (typeof a === "object" && typeof b === "object") {
    const out = { ...b }
    for (const [id, e] of Object.entries(a)) out[id] = typeof e === "object" && typeof out[id] === "object" ? { ...out[id], ...e } : e ?? out[id]
    return out
  }
  return a
}

async function loadProfile(user) {
  const c = await sb()
  const { data } = await c.from("profiles").select("pseudo, data").eq("id", user.id).maybeSingle()
  current = { id: user.id, email: user.email, pseudo: data?.pseudo ?? user.user_metadata?.pseudo ?? user.email.split("@")[0] }
  const remote = data?.data ?? {}
  for (const k of SYNCED) {
    const m = merge(k, readLocal(k), remote[k])
    if (m != null) writeLocal(k, m)
  }
  await pushData()
  changed()
}

export async function pushData() {
  if (!current) return
  const c = await sb()
  const data = Object.fromEntries(SYNCED.map((k) => [k, readLocal(k)]).filter(([, v]) => v != null))
  await c.from("profiles").upsert({ id: current.id, pseudo: current.pseudo, data, updated_at: new Date().toISOString() })
}

export async function initAccount() {
  const c = await sb()
  if (!c) return
  const { data } = await c.auth.getSession()
  if (data.session?.user) await loadProfile(data.session.user)
  c.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") { current = null; changed() }
    else if (event === "SIGNED_IN" && session?.user && session.user.id !== current?.id) loadProfile(session.user)
  })
  // On sauvegarde quand on quitte l'appli (ou qu'on change d'onglet)
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") pushData().catch(() => {}) })
}

export async function signUp({ pseudo, email, password }) {
  const c = await sb()
  if (password.length < 8) return { error: "Le mot de passe doit faire au moins 8 caractères." }
  const { data, error } = await c.auth.signUp({ email, password, options: { data: { pseudo }, emailRedirectTo: `${location.origin}/moi` } })
  if (error) return { error: fr(error) }
  if (!data.session) return { confirm: true } // e-mail de confirmation envoyé
  return {}
}

export async function signIn({ email, password }) {
  const c = await sb()
  const { error } = await c.auth.signInWithPassword({ email, password })
  return error ? { error: fr(error) } : {}
}

export async function resetPassword(email) {
  const c = await sb()
  const { error } = await c.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/compte?nouveau=1` })
  return error ? { error: fr(error) } : {}
}

export async function setNewPassword(password) {
  const c = await sb()
  if (password.length < 8) return { error: "Le mot de passe doit faire au moins 8 caractères." }
  const { error } = await c.auth.updateUser({ password })
  return error ? { error: fr(error) } : {}
}

export async function signOut() {
  await pushData().catch(() => {})
  const c = await sb()
  await c.auth.signOut()
  current = null
  changed()
}

// Connexion avec Google (à activer dans Supabase : Authentication > Providers > Google)
export async function signInWithGoogle() {
  const c = await sb()
  if (!c) return { error: "La connexion n'est pas encore activée." }
  const { error } = await c.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/moi` } })
  return error ? { error: fr(error) } : {}
}
