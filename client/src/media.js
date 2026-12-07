import V2 from "./videos-v2.json"
// Où sont les vidéos : en local dans /videos, en ligne sur la Release GitHub
// (réglé par VITE_VIDEO_BASE au moment du build, voir README).
const BASE1 = (import.meta.env.VITE_VIDEO_BASE || "/videos").replace(/\/$/, "")
// Les vidéos refaites (nouveau Fou, voix…) sont sur la Release videos-v2 ; les autres restent en v1.
// Ajouter un id dans videos-v2.json dès que sa version 2 est en ligne (1080p ET 720p).
const BASE2 = (import.meta.env.VITE_VIDEO_BASE_V2 || BASE1.replace(/videos-v1$/, "videos-v2")).replace(/\/$/, "")
const v2 = new Set(V2)
const base = (id) => (v2.has(id) ? BASE2 : BASE1)

// 1080p (~5 Mb/s) sur Wi-Fi et bonne 4G ; 720p (~2 Mb/s) sur connexion lente ou « économie de données ».
// Safari (iPhone) ne donne pas la vitesse de connexion : 1080p par défaut, et si la vidéo
// cale trop au démarrage, le lecteur repasse en 720p (voir connexionLente / passerEn720).
export function connexionLente() {
  const c = typeof navigator !== "undefined" ? navigator.connection : null
  if (!c) return false
  return !!c.saveData || /(^|-)2g|3g/.test(c.effectiveType ?? "") || (c.downlink > 0 && c.downlink < 3)
}
let SMALL = typeof window !== "undefined" && connexionLente()
export function passerEn720() { SMALL = true }
// Vidéos dont la version 720p n'existe pas (encore) : on retombe sur la 1080p.
const missing = new Set()

// La qualité d'une vidéo est choisie une fois : passer en 720p ne touche que les vidéos suivantes
// (changer la source d'une vidéo en cours la ferait repartir du début).
const choix = new Map()
export function videoUrl(id) {
  if (missing.has(id)) return `${base(id)}/${id}.mp4`
  if (!choix.has(id)) choix.set(id, SMALL)
  return choix.get(id) ? `${base(id)}/${id}-720.mp4` : `${base(id)}/${id}.mp4`
}

// À appeler quand une vidéo ne charge pas. Renvoie true s'il existe une autre version à essayer.
export function videoFailed(id) {
  if (!choix.get(id) || missing.has(id)) return false
  missing.add(id)
  return true
}

// les vignettes restent servies par le site (petites images)
export const posterUrl = (id) => `/videos/posters/${id}.jpg`
