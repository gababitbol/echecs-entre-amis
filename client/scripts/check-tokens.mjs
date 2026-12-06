// Vérifie le système de design :
// 1. aucune couleur en dur hors src/ui/tokens.css (CSS, style={{…}} et chaînes des .jsx) ;
// 2. aucune var(--x) lue qui ne soit définie nulle part (variable orpheline).
// Exceptions : Icons.jsx et les logos SVG en ligne (logo Google), marqués « token-ok ».
import fs from "node:fs"
import path from "node:path"

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../src")
const files = []
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
  const p = path.join(d, e.name)
  if (e.isDirectory()) walk(p)
  else if (/\.(css|jsx|js)$/.test(e.name)) files.push(p)
})
walk(root)

const COLOR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/g
const TOKENS = path.join(root, "ui/tokens.css")
const SKIP = new Set(["Icons.jsx"])
const hard = []
const defined = new Set()
const read = []

for (const f of files) {
  const src = fs.readFileSync(f, "utf8")
  const rel = path.relative(root, f)
  for (const m of src.matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)) defined.add(m[1])
  // variables posées en ligne depuis le JS : style={{ "--x": … }} ou setProperty("--x")
  for (const m of src.matchAll(/["'](--[a-zA-Z0-9-]+)["']\s*[:,)]/g)) defined.add(m[1])
  for (const m of src.matchAll(/var\((--[a-zA-Z0-9-]+)/g)) read.push([rel, m[1]])
  // noms de tokens passés en chaîne puis lus par cssVar("--x")
  if (f === TOKENS || SKIP.has(path.basename(f)) || f.endsWith(".js")) continue
  src.split("\n").forEach((line, i) => {
    if (line.includes("token-ok")) return
    if (f.endsWith(".jsx") && !/style=|["'`]/.test(line)) return
    if (COLOR.test(line)) hard.push(`${rel}:${i + 1}: ${line.trim().slice(0, 110)}`)
    COLOR.lastIndex = 0
  })
}

// 3. espacements hors échelle (margin, padding, gap) : px/rem/em ≥ 4 px qui ne sont pas un token
const spacing = []
const SPACE_DECL = /(?:^|[;{\s])((?:margin|padding)(?:-[a-z-]+)?|gap|row-gap|column-gap)\s*:\s*([^;}]*)/g
const SPACE_JSX = /\b(margin|padding|gap)[A-Za-z]*\s*:\s*(-?\d+(?:\.\d+)?|["'][^"']*["'])/g
const tooBig = (val) => {
  const clean = val.replace(/var\(--tabbar-h,\s*\d+px\)/g, "")
  return [...clean.matchAll(/(\d*\.?\d+)(px|rem|em)\b/g)].some(([, n, u]) => (u === "px" ? +n : +n * 16) >= 4)
}
for (const f of files) {
  if (f === TOKENS) continue
  const src = fs.readFileSync(f, "utf8"); const rel = path.relative(root, f)
  if (f.endsWith(".css")) for (const m of src.matchAll(SPACE_DECL)) { if (tooBig(m[2])) spacing.push(`${rel}: ${m[1]}: ${m[2].trim()}`) }
  if (f.endsWith(".jsx")) src.split("\n").forEach((line, i) => {
    if (!line.includes("style=") || line.includes("token-ok")) return
    for (const m of line.matchAll(SPACE_JSX)) { const v = m[2]; if (/^-?\d/.test(v) ? Math.abs(+v) >= 4 : tooBig(v)) spacing.push(`${rel}:${i + 1}: ${m[0]}`) }
  })
}

const orphans = read.filter(([, v]) => !v.endsWith("-") && !defined.has(v))
console.log(`${hard.length} couleur(s) en dur hors tokens.css`)
hard.forEach((h) => console.log("  " + h))
console.log(`${spacing.length} espacement(s) hors échelle`)
spacing.forEach((h) => console.log("  " + h))
console.log(`${orphans.length} variable(s) CSS orpheline(s)`)
orphans.forEach(([f, v]) => console.log(`  ${f}: ${v}`))
process.exit(hard.length || orphans.length || spacing.length ? 1 : 0)
