// Progression des leçons, gardée dans le navigateur (pas de compte).
// { "mat-du-berger": { vu: true, reussi: true, essais: 2 } }
const KEY = "lessonProgress"

export function getProgress() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {}
  } catch {
    return {}
  }
}

export function saveProgress(id, patch) {
  const all = getProgress()
  all[id] = { ...all[id], ...patch }
  markActive()
  try {
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    // stockage indisponible : tant pis, la leçon marche quand même
  }
  return all[id]
}

// ---- Série de jours (comme une flamme) : un jour compte dès qu'on regarde une leçon,
// qu'on en rejoue une ou qu'on réussit le défi du jour.
const DAYS = "activityDays"
export const today = () => new Date().toLocaleDateString("sv-SE") // AAAA-MM-JJ, heure locale

export function markActive() {
  try {
    const days = JSON.parse(localStorage.getItem(DAYS)) ?? []
    if (days[days.length - 1] !== today()) {
      days.push(today())
      localStorage.setItem(DAYS, JSON.stringify(days.slice(-400)))
    }
  } catch {
    // pas de stockage : pas de série
  }
}

export function getStreak() {
  let days
  try {
    days = new Set(JSON.parse(localStorage.getItem(DAYS)) ?? [])
  } catch {
    return 0
  }
  const d = new Date()
  // la série tient encore si on n'a pas encore joué aujourd'hui mais qu'on a joué hier
  if (!days.has(today())) d.setDate(d.getDate() - 1)
  let n = 0
  while (days.has(d.toLocaleDateString("sv-SE"))) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}
