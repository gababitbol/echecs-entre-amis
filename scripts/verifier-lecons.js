// Vérifie toutes les leçons de client/src/lessons : `npm run verifier`
// 1. chaque coup est légal (chess.js)
// 2. une leçon marquée fin = "mat" finit bien par un mat
// 3. les explications, flèches et l'erreur pointent sur des coups qui existent
// 4. l'erreur est bien jouée par l'adversaire, et chaque flèche part d'une pièce
// (L'évaluation Stockfish viendra à l'étape 6.)
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { Chess } from "../server/node_modules/chess.js/dist/esm/chess.js"

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../client/src/lessons")
const SQUARE = /^[a-h][1-8]$/
const FINS = ["mat", "gain-dame", "gain-piece", "gain-materiel", "attaque"]
let errors = 0
let warnings = 0
const ids = new Set()

for (const file of fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
  const problems = []
  const warn = []
  let l
  try {
    l = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"))
  } catch (e) {
    console.log(`✗ ${file} : JSON invalide (${e.message})`)
    errors++
    continue
  }
  for (const k of ["id", "nom", "accroche", "categorie", "couleur", "niveau", "idee", "coups", "fin", "conclusion", "defense"]) {
    if (l[k] === undefined || l[k] === "") problems.push(`champ manquant : ${k}`)
  }
  if (ids.has(l.id)) problems.push(`id en double : ${l.id}`)
  ids.add(l.id)
  if (`${l.id}.json` !== file) problems.push("le nom du fichier doit être <id>.json")
  if (!["blancs", "noirs"].includes(l.couleur)) problems.push(`couleur inconnue : ${l.couleur}`)
  if (!FINS.includes(l.fin)) problems.push(`fin inconnue : ${l.fin}`)

  const chess = new Chess()
  const positions = [] // position après chaque demi-coup
  for (const [i, san] of (l.coups ?? []).entries()) {
    try {
      chess.move(san)
      positions.push(chess.fen())
    } catch {
      problems.push(`coup ${i} illégal : ${san}`)
      break
    }
  }
  const n = l.coups?.length ?? 0
  if (positions.length === n) {
    if (l.fin === "mat" && !chess.isCheckmate()) problems.push("fin = mat, mais la position finale n'est pas un mat")
    if (l.fin !== "mat" && chess.isCheckmate()) warn.push("la ligne finit par un mat : mettre fin = \"mat\"")
  }

  const inRange = (k) => Number.isInteger(+k) && +k >= 0 && +k < n
  for (const k of Object.keys(l.explications ?? {})) if (!inRange(k)) problems.push(`explication hors limites : ${k}`)
  for (const [k, arrows] of Object.entries(l.fleches ?? {})) {
    if (!inRange(k)) problems.push(`flèche hors limites : ${k}`)
    for (const a of arrows) {
      const from = a.slice(0, 2)
      const to = a.slice(2, 4)
      if (a.length !== 4 || !SQUARE.test(from) || !SQUARE.test(to)) problems.push(`flèche invalide : ${a}`)
      else if (positions[+k] && !new Chess(positions[+k]).get(from)) warn.push(`flèche ${a} (coup ${k}) : aucune pièce en ${from}`)
    }
  }
  // Le camp qui joue le coup i : blancs si i est pair
  const heroParity = l.couleur === "blancs" ? 0 : 1
  if (l.erreur !== undefined) {
    if (!inRange(l.erreur)) problems.push(`erreur hors limites : ${l.erreur}`)
    else if (l.erreur % 2 === heroParity) problems.push(`l'erreur (coup ${l.erreur}) doit être jouée par l'adversaire`)
  }
  if ((n - 1) % 2 !== heroParity) warn.push("la ligne devrait finir par un coup du camp gagnant")

  errors += problems.length
  warnings += warn.length
  const mark = problems.length ? "✗" : "✓"
  console.log(`${mark} ${l.id ?? file} (${n} demi-coups, fin : ${l.fin})`)
  for (const p of problems) console.log(`    ERREUR : ${p}`)
  for (const w of warn) console.log(`    attention : ${w}`)
}

console.log(`\n${ids.size} leçons, ${errors} erreur(s), ${warnings} avertissement(s)`)
process.exit(errors ? 1 : 0)
