// Lit la valeur d'un token CSS (ex. "--arrow") pour les endroits qui
// n'acceptent pas var(), comme les flèches SVG de l'échiquier.
export function cssVar(name, el = typeof document !== "undefined" ? document.documentElement : null) {
  if (!el) return ""
  return getComputedStyle(el).getPropertyValue(name).trim()
}
