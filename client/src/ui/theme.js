// Thème : "dark" (défaut), "light" ou "system" (comme le téléphone).
// Gardé dans localStorage.theme ; appliqué sur <html data-theme>.
// Le script en ligne de index.html fait la même chose avant l'affichage (pas de flash).
const KEY = "theme"
const media = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null

export function getThemeChoice() {
  try { return localStorage.getItem(KEY) || "dark" } catch { return "dark" }
}

function resolved(choice) {
  if (choice === "system") return media?.matches ? "light" : "dark"
  return choice === "light" ? "light" : "dark"
}

export function applyTheme(choice = getThemeChoice()) {
  const t = resolved(choice)
  const root = document.documentElement
  if (t === "light") root.setAttribute("data-theme", "light")
  else root.removeAttribute("data-theme")
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute("content", getComputedStyle(root).getPropertyValue("--bg").trim())
}

export function setThemeChoice(choice) {
  try { localStorage.setItem(KEY, choice) } catch { /* stockage indisponible */ }
  applyTheme(choice)
}

media?.addEventListener?.("change", () => getThemeChoice() === "system" && applyTheme("system"))
