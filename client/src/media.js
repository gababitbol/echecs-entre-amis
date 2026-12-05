// Où sont les vidéos : en local dans /videos, en ligne sur la Release GitHub
// (réglé par VITE_VIDEO_BASE au moment du build, voir README).
const BASE = (import.meta.env.VITE_VIDEO_BASE || "/videos").replace(/\/$/, "")

export const videoUrl = (id) => `${BASE}/${id}.mp4`
// les vignettes restent servies par le site (petites images)
export const posterUrl = (id) => `/videos/posters/${id}.jpg`
