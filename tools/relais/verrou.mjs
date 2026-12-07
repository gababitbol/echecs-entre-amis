// Verrou du relais Claude ⇄ Codex, stocké dans RELAIS.md (dossier principal).
// node tools/relais/verrou.mjs etat | prendre <Qui> [--si-perime] | rafraichir <Qui> | liberer <Qui> <Suivant>
// Code de sortie : 0 = OK ; 2 = refusé (verrou tenu par l'autre et pas périmé).
import fs from "node:fs"

const FICHIER = process.env.RELAIS_FICHIER || "/Users/gabrielabitbol/VS/echecs/RELAIS.md"
const PERIME_MS = 20 * 60 * 1000 // 20 min sans nouvelles → l'autre peut reprendre
const RE = /^VERROU: (.+?) \| depuis (\S+) \| suivant: (\S+)$/m

const texte = fs.readFileSync(FICHIER, "utf8")
const m = texte.match(RE)
if (!m) { console.error("Ligne VERROU introuvable dans RELAIS.md"); process.exit(1) }
const etat = { tenu: m[1].replace(/^EN COURS : /, ""), libre: m[1] === "LIBRE", depuis: new Date(m[2]), suivant: m[3] }
const age = Date.now() - etat.depuis.getTime()
const perime = !etat.libre && age > PERIME_MS

const maintenant = () => {
  const d = new Date(), off = -d.getTimezoneOffset(), p = (n) => String(Math.abs(n)).padStart(2, "0")
  const local = new Date(d.getTime() + off * 60000).toISOString().slice(0, 16)
  return `${local}${off >= 0 ? "+" : "-"}${p(Math.trunc(off / 60))}:${p(off % 60)}`
}
const ecrire = (ligne) => fs.writeFileSync(FICHIER, texte.replace(RE, ligne))

const [cmd, qui, suivant] = process.argv.slice(2)
if (cmd === "etat") {
  console.log(JSON.stringify({ ...etat, ageMin: Math.round(age / 60000), perime }))
} else if (cmd === "prendre") {
  if (!etat.libre && etat.tenu !== qui && !perime) {
    console.error(`Refusé : EN COURS : ${etat.tenu} depuis ${Math.round(age / 60000)} min.`)
    process.exit(2)
  }
  if (etat.libre && process.argv.includes("--si-suivant") && etat.suivant !== qui) {
    console.error(`Refusé : le suivant prévu est ${etat.suivant}.`)
    process.exit(2)
  }
  ecrire(`VERROU: EN COURS : ${qui} | depuis ${maintenant()} | suivant: ${etat.suivant}`)
  console.log(`Verrou pris par ${qui}${perime ? ` (l'ancien, ${etat.tenu}, était périmé)` : ""}.`)
} else if (cmd === "rafraichir") {
  if (etat.tenu !== qui) { console.error(`Refusé : le verrou n'est pas à ${qui}.`); process.exit(2) }
  ecrire(`VERROU: EN COURS : ${qui} | depuis ${maintenant()} | suivant: ${etat.suivant}`)
} else if (cmd === "liberer") {
  if (!etat.libre && etat.tenu !== qui) { console.error(`Refusé : le verrou est à ${etat.tenu}.`); process.exit(2) }
  ecrire(`VERROU: LIBRE | depuis ${maintenant()} | suivant: ${suivant || (qui === "Claude" ? "Codex" : "Claude")}`)
  console.log("Verrou libéré.")
} else {
  console.error("Usage : etat | prendre <Qui> | rafraichir <Qui> | liberer <Qui> <Suivant>")
  process.exit(1)
}
