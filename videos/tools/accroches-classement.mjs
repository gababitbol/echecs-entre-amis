// Classement des accroches de 6 s d'après le tableau « Banque d'accroches » de RELAIS.md
// (une ligne par vidéo publiée : date | vidéo | accroche | taux de swipe des 3 premières secondes après 48 h).
// Usage : node videos/tools/accroches-classement.mjs
import fs from "node:fs"
import { BANQUE, NOMS } from "./accroches-rotation.mjs"

const texte = fs.readFileSync(new URL("../../RELAIS.md", import.meta.url), "utf8")
const bloc = texte.split("## Banque d'accroches")[1]?.split("\n## ")[0] ?? ""
const lignes = bloc.split("\n").filter((l) => /^\|\s*\d{4}-\d{2}-\d{2}/.test(l))
const stats = Object.fromEntries(BANQUE.map((t) => [t, []]))
for (const l of lignes) {
  const [, , , acc, taux] = l.split("|").map((x) => x.trim())
  const t = BANQUE.find((b) => b === acc || NOMS[b] === acc)
  const v = parseFloat((taux ?? "").replace(",", "."))
  if (t && !Number.isNaN(v)) stats[t].push(v)
}
// le taux de swipe : plus il est BAS, mieux c'est (moins de gens partent dans les 3 premières secondes)
const rang = BANQUE.map((t) => ({ t, n: stats[t].length, moy: stats[t].length ? stats[t].reduce((a, b) => a + b, 0) / stats[t].length : null }))
  .sort((a, b) => (a.moy ?? 999) - (b.moy ?? 999))
console.log("Classement des accroches (swipe des 3 premières secondes, le plus bas d'abord)")
for (const [i, r] of rang.entries()) console.log(`${i + 1}. ${NOMS[r.t]} : ${r.moy === null ? "pas encore de mesure" : `${r.moy.toFixed(1)} % de swipe (${r.n} vidéo${r.n > 1 ? "s" : ""})`}`)
