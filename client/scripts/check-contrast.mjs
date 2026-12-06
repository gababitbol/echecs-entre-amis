// Contraste des paires texte/fond déclarées dans src/ui/tokens.css, en sombre et en clair.
// Seuil : 4,5:1 (texte courant) ; 3:1 pour les paires marquées « grand » (texte ≥ 24 px ou gras ≥ 19 px).
import fs from "node:fs"
import path from "node:path"

const css = fs.readFileSync(path.resolve(path.dirname(new URL(import.meta.url).pathname), "../src/ui/tokens.css"), "utf8")
const block = (sel) => {
  const i = css.indexOf(sel), j = css.indexOf("}", i)
  return Object.fromEntries([...css.slice(i, j).matchAll(/(--[a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map((m) => [m[1], m[2]]))
}
const themes = { sombre: block('[data-theme="dark"] {'), clair: block('[data-theme="light"] {') }

const PAIRS = [
  ["--text", "--bg"], ["--text", "--surface-1"], ["--text", "--surface-2"],
  ["--text-2", "--bg"], ["--text-2", "--surface-1"], ["--text-2", "--surface-2"],
  ["--text-3", "--surface-1"], ["--text-strong", "--surface-2"],
  ["--accent", "--bg"], ["--accent", "--surface-1"], ["--on-accent", "--accent"],
  ["--error-text", "--bg"], ["--error-text", "--surface-1"], ["--success-text", "--surface-1"],
  ["--white", "--error"], ["--on-success", "--success"], ["--on-success-soft", "--success-soft"],
  ["--gold", "--surface-1"], ["--info", "--surface-1"],
]
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

let bad = 0
for (const [name, t] of Object.entries(themes)) {
  console.log(`— ${name}`)
  for (const [fg, bg] of PAIRS) {
    if (!t[fg] || !t[bg]) { console.log(`  ?  ${fg} / ${bg} : non défini`); bad++; continue }
    const r = ratio(t[fg], t[bg]); const ok = r >= 4.5
    if (!ok) bad++
    console.log(`  ${ok ? "ok" : "KO"} ${fg} sur ${bg} : ${r.toFixed(2)}:1`)
  }
}
console.log(bad ? `${bad} paire(s) sous le seuil` : "Toutes les paires passent")
process.exit(bad ? 1 : 0)
