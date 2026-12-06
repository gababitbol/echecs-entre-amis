// Petits sons générés avec Web Audio (pas de fichiers à télécharger).
let ctx = null
let muted = (() => { try { return localStorage.getItem("soundsOff") === "1" } catch { return false } })()
export const isMuted = () => muted
export function setMuted(v) {
  muted = v
  try { localStorage.setItem("soundsOff", v ? "1" : "0") } catch { /* rien */ }
}

function tone(freq, duration, { type = "sine", volume = 0.15, delay = 0 } = {}) {
  if (muted) return
  ctx ??= new (window.AudioContext || window.webkitAudioContext)()
  const start = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.value = freq
  gain.gain.setValueAtTime(volume, start)
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
  osc.connect(gain).connect(ctx.destination)
  osc.start(start)
  osc.stop(start + duration)
}

export const sounds = {
  move: () => tone(420, 0.08, { type: "triangle" }),
  capture: () => {
    tone(300, 0.07, { type: "square", volume: 0.08 })
    tone(220, 0.1, { type: "triangle", delay: 0.04 })
  },
  check: () => {
    tone(660, 0.09, { type: "triangle" })
    tone(880, 0.12, { type: "triangle", delay: 0.08 })
  },
  end: () => {
    tone(523, 0.15, { type: "triangle" })
    tone(659, 0.15, { type: "triangle", delay: 0.12 })
    tone(784, 0.3, { type: "triangle", delay: 0.24 })
  },
}
