// Textes des voix propres aux vidéos courtes : accroche de chaque leçon + phrases communes
// node tools/make-short-lines.mjs → scripts/short-lines.json (puis python3 tools/tts_lines.py scripts/short-lines.json)
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { spoken } from "./make-script.mjs"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const LESSONS = path.join(ROOT, "../client/src/lessons")
const lines = {
  "voices/_common/erreur": "Et là… grosse erreur !",
  "voices/_common/think": "À toi ! Trouve le coup gagnant. Écris-le en commentaire !",
  "voices/_common/outro": "Un coup de génie par jour : abonne-toi à Fou du Roi !",
}
for (const f of fs.readdirSync(LESSONS).filter((f) => f.endsWith(".json"))) {
  const l = JSON.parse(fs.readFileSync(path.join(LESSONS, f), "utf8"))
  const hook =
    l.categorie === "partie-celebre"
      ? `${l.nom}. Le coup le plus fou de la partie arrive. Regarde bien.`
      : `${l.accroche}. Regarde bien, ça va très vite.`
  lines[`voices/${l.id}/hook`] = spoken(hook)
}
fs.writeFileSync(path.join(ROOT, "scripts/short-lines.json"), JSON.stringify(lines, null, 2))
console.log(Object.keys(lines).length, "phrases")
