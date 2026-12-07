// Récupère les dernières parties d'un joueur sur chess.com ou Lichess (API publiques, sans clé).
// Utilisé par la fonction Vercel /api/parties et par le serveur local (server/index.js).
// Règles des deux sites : une requête à la fois, User-Agent clair, cache 24 h.
import { Chess } from "chess.js"

const UA = "FouDuRoi/1.0 (+https://fou-du-roi.vercel.app)"
const MAX = 50
const JOUR = 24 * 3600 * 1000
const cache = new Map() // "site:pseudo" → { t, data } ; au plus CACHE_MAX entrées (les plus anciennes partent)
const CACHE_MAX = 200
const enCours = new Map() // "site:pseudo" → promesse : deux demandes pour le même joueur = un seul appel
// Une seule récupération à la fois vers chess.com / Lichess (leurs règles) ; au-delà de 20 en attente, on refuse
const ATTENTE_MAX = 20
let file = Promise.resolve()
let enAttente = 0
function aTonTour(travail) {
  if (enAttente >= ATTENTE_MAX) return Promise.reject(new ErreurFou("occupe", "Beaucoup de monde en ce moment. Réessaie dans 1 minute.", 503))
  enAttente++
  const r = file.then(travail).finally(() => { enAttente-- })
  file = r.catch(() => {})
  return r
}

export class ErreurFou extends Error {
  constructor(code, message, status = 400) { super(message); this.code = code; this.status = status }
}
const MESSAGES = {
  introuvable: "Je ne trouve personne avec ce pseudo. Vérifie l'orthographe ?",
  chesscom: "chess.com fait la sieste. Réessaie dans 1 minute.",
  lichess: "Lichess fait la sieste. Réessaie dans 1 minute.",
  pseudo: "Ce pseudo a une drôle de tête. Seulement des lettres, des chiffres, - et _.",
}

const attendre = (ms) => new Promise((r) => setTimeout(r, ms))

async function demander(url, site, accept = "application/json", essais = 2) {
  let r
  try {
    r = await fetch(url, { headers: { "User-Agent": UA, Accept: accept }, signal: AbortSignal.timeout(20000) })
  } catch {
    throw new ErreurFou("indisponible", MESSAGES[site], 503)
  }
  if (r.status === 404) throw new ErreurFou("introuvable", MESSAGES.introuvable, 404)
  // trop de requêtes : on attend (60 s demandées par Lichess) puis on réessaie une fois
  if (r.status === 429 && essais > 1) { await attendre(site === "lichess" ? 60000 : 5000); return demander(url, site, accept, essais - 1) }
  if (!r.ok) throw new ErreurFou("indisponible", MESSAGES[site], 503)
  return r
}

// « 0:02:59.9 » → secondes
const enSecondes = (t) => t.split(":").reduce((s, x) => s * 60 + Number(x), 0)
const CADENCES = { bullet: "bullet", blitz: "blitz", rapid: "rapide", classical: "classique", daily: "classique", correspondence: "classique" }

// ---------- chess.com ----------
function partieChesscom(g, pseudo) {
  if (g.rules !== "chess" || !g.pgn) return null
  const moi = g.white.username.toLowerCase() === pseudo ? "w" : g.black.username.toLowerCase() === pseudo ? "b" : null
  if (!moi) return null
  const c = new Chess()
  try { c.loadPgn(g.pgn) } catch { return null }
  const coups = c.history()
  if (coups.length <= 20) return null
  const res = (moi === "w" ? g.white : g.black).result
  const resultat = res === "win" ? "gagne" : ["agreed", "repetition", "stalemate", "insufficient", "50move", "timevsinsufficient"].includes(res) ? "nulle" : "perdu"
  const horloges = [...g.pgn.matchAll(/%clk ([\d:.]+)/g)].map((m) => enSecondes(m[1]))
  const ecoUrl = /\[ECOUrl "([^"]+)"\]/.exec(g.pgn)?.[1]
  const ouverture = ecoUrl ? decodeURIComponent(ecoUrl.split("/").pop()).replace(/-/g, " ").replace(/\s+\d.*$/, "").replace(/\s+(with|and)$/i, "") : null
  const adv = moi === "w" ? g.black : g.white
  return {
    id: g.uuid ?? g.url, site: "chesscom", url: g.url, date: g.end_time * 1000, couleur: moi, resultat,
    cadence: CADENCES[g.time_class] ?? g.time_class, ouverture, coups,
    horloges: horloges.length === coups.length ? horloges : null,
    tempsInitial: Number(String(g.time_control).split("+")[0]) || null,
    adversaire: adv.username, eloAdversaire: adv.rating, elo: (moi === "w" ? g.white : g.black).rating,
  }
}

async function chesscom(pseudo) {
  const archives = (await (await demander(`https://api.chess.com/pub/player/${pseudo}/games/archives`, "chesscom")).json()).archives ?? []
  const parties = []
  // du mois le plus récent vers le plus ancien, une requête à la fois, jusqu'à 50 parties
  for (const url of archives.slice().reverse()) {
    if (parties.length >= MAX) break
    const mois = (await (await demander(url, "chesscom")).json()).games ?? []
    for (const g of mois.slice().reverse()) {
      const p = partieChesscom(g, pseudo)
      if (p) parties.push(p)
      if (parties.length >= MAX) break
    }
  }
  return parties
}

// ---------- Lichess ----------
function partieLichess(g, pseudo) {
  if (g.variant !== "standard" || ["created", "started", "aborted", "noStart"].includes(g.status)) return null
  const moi = g.players.white.user?.name?.toLowerCase() === pseudo ? "w" : g.players.black.user?.name?.toLowerCase() === pseudo ? "b" : null
  if (!moi) return null
  const coups = (g.moves ?? "").split(" ").filter(Boolean)
  if (coups.length <= 20) return null
  const adv = moi === "w" ? g.players.black : g.players.white
  // évaluations déjà calculées par Lichess (vues des blancs) : inutile de relancer Stockfish
  const evals = Array.isArray(g.analysis) && g.analysis.length ? g.analysis.map((a) => (a.mate != null ? { mate: a.mate } : a.eval != null ? { cp: a.eval } : null)) : null
  return {
    id: g.id, site: "lichess", url: `https://lichess.org/${g.id}`, date: g.lastMoveAt ?? g.createdAt, couleur: moi,
    resultat: !g.winner ? "nulle" : g.winner === (moi === "w" ? "white" : "black") ? "gagne" : "perdu",
    cadence: CADENCES[g.speed] ?? g.speed, ouverture: g.opening?.name?.split(":")[0] ?? null, coups,
    horloges: Array.isArray(g.clocks) ? g.clocks.map((c) => c / 100) : null,
    tempsInitial: g.clock?.initial ?? null,
    evals,
    adversaire: adv.user?.name ?? "Anonyme", eloAdversaire: adv.rating, elo: (moi === "w" ? g.players.white : g.players.black).rating,
  }
}

async function lichess(pseudo) {
  const url = `https://lichess.org/api/games/user/${pseudo}?max=${MAX + 20}&perfType=bullet,blitz,rapid,classical&opening=true&evals=true&clocks=true`
  const texte = await (await demander(url, "lichess", "application/x-ndjson")).text()
  const parties = []
  for (const ligne of texte.split("\n")) {
    if (!ligne.trim()) continue
    let g
    try { g = JSON.parse(ligne) } catch { continue }
    const p = partieLichess(g, pseudo)
    if (p) parties.push(p)
    if (parties.length >= MAX) break
  }
  return parties
}

// Point d'entrée : { site: "chesscom" | "lichess", pseudo } → { parties, avertissement? }
export async function recupererParties({ site, pseudo }) {
  pseudo = String(pseudo ?? "").trim().toLowerCase()
  if (!/^[a-z0-9_-]{2,30}$/.test(pseudo)) throw new ErreurFou("pseudo", MESSAGES.pseudo, 400)
  if (site !== "chesscom" && site !== "lichess") throw new ErreurFou("site", "Choisis chess.com ou Lichess.", 400)
  const cle = `${site}:${pseudo}`
  const vu = cache.get(cle)
  if (vu && Date.now() - vu.t < JOUR) return vu.data
  if (vu) cache.delete(cle)
  if (enCours.has(cle)) return enCours.get(cle)
  const p = aTonTour(() => chercher(site, pseudo)).then((data) => {
    cache.set(cle, { t: Date.now(), data })
    while (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value)
    return data
  }).finally(() => enCours.delete(cle))
  enCours.set(cle, p)
  return p
}

async function chercher(site, pseudo) {
  const parties = site === "chesscom" ? await chesscom(pseudo) : await lichess(pseudo)
  return {
    site, pseudo, parties,
    avertissement: parties.length < 10 ? `Seulement ${parties.length} partie${parties.length > 1 ? "s" : ""} trouvée${parties.length > 1 ? "s" : ""} : le rapport sera moins fiable.` : null,
  }
}

// Pour une requête HTTP (Vercel ou Express) : réponse JSON + bon code
export async function repondre(query, res) {
  try {
    const data = await recupererParties({ site: query.site, pseudo: query.pseudo })
    res.setHeader("Cache-Control", "public, s-maxage=86400, max-age=600")
    res.status(200).json(data)
  } catch (e) {
    const err = e instanceof ErreurFou ? e : new ErreurFou("indisponible", "Petit bug de mon côté. Réessaie dans 1 minute.", 500)
    res.status(err.status).json({ erreur: err.code, message: err.message })
  }
}
