// Où sont les vidéos : en local dans /videos, en ligne sur la Release GitHub
// (réglé par VITE_VIDEO_BASE au moment du build, voir README).
const BASE = (import.meta.env.VITE_VIDEO_BASE || "/videos").replace(/\/$/, "")

// Téléphones et tablettes : version 720p, 4 fois plus légère (même netteté sur un petit écran).
const SMALL = typeof window !== "undefined" && Math.min(window.screen.width, window.screen.height) < 900
// Vidéos dont la version 720p n'existe pas (encore) : on retombe sur la 1080p.
const missing = new Set()

export const videoUrl = (id) => (SMALL && !missing.has(id) ? `${BASE}/${id}-720.mp4` : `${BASE}/${id}.mp4`)

// À appeler quand une vidéo ne charge pas. Renvoie true s'il existe une autre version à essayer.
export function videoFailed(id) {
  if (!SMALL || missing.has(id)) return false
  missing.add(id)
  return true
}

// les vignettes restent servies par le site (petites images)
export const posterUrl = (id) => `/videos/posters/${id}.jpg`
