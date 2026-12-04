import fr from "./fr.js"

const languages = { fr }
let current = languages.fr

export function setLanguage(code) {
  current = languages[code] ?? languages.fr
  document.documentElement.lang = code
  document.documentElement.dir = current.dir
}

// t("status.turn", { color: "Blancs" }) → "Aux Blancs de jouer"
export function t(key, vars = {}) {
  const text = current[key] ?? languages.fr[key] ?? key
  return text.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? "")
}
