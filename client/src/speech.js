// Voix off des leçons (synthèse vocale du navigateur, gratuite et hors ligne).
let voice = null

function pickVoice() {
  const voices = window.speechSynthesis?.getVoices() ?? []
  const fr = voices.filter((v) => v.lang?.toLowerCase().startsWith("fr"))
  // On préfère les voix "naturelles" / "premium" quand elles existent
  voice = fr.find((v) => /premium|enhanced|natural|amélioré/i.test(v.name)) ?? fr.find((v) => v.lang === "fr-FR") ?? fr[0] ?? null
}

if (typeof window !== "undefined" && window.speechSynthesis) {
  pickVoice()
  window.speechSynthesis.onvoiceschanged = pickVoice
}

export const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window

// Rend la notation lisible à voix haute : "...Cf6" → "cavalier f6"
function readable(text) {
  const names = { R: "roi", D: "dame", T: "tour", F: "fou", C: "cavalier" }
  return text
    .replace(/\.\.\./g, "")
    .replace(/\b([RDTFC])x?([a-h][1-8])/g, (_, p, sq) => `${names[p]} ${sq}`)
    .replace(/\bO-O-O\b/g, "grand roque")
    .replace(/\bO-O\b/g, "petit roque")
}

// Lit le texte ; onEnd est appelé à la fin (ou tout de suite si pas de voix)
export function speak(text, onEnd, speed = 1) {
  if (!canSpeak || !text) return onEnd?.()
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(readable(text))
  u.lang = "fr-FR"
  if (voice) u.voice = voice
  u.rate = 1.05 * speed
  let done = false
  const finish = () => {
    if (done) return
    done = true
    onEnd?.()
  }
  u.onend = finish
  u.onerror = finish
  window.speechSynthesis.speak(u)
  return () => {
    done = true
  }
}

export function stopSpeaking() {
  if (canSpeak) window.speechSynthesis.cancel()
}
