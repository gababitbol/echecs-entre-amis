// Génère TEXTES.md (« Comment ça marche ») à partir de src/aide/textes.js (la seule source).
import { writeFileSync } from "node:fs"
import { AIDES, AVANTAGES } from "../src/aide/textes.js"
let md = "# TEXTES — Comment ça marche\n\n> Fichier généré : ne pas modifier ici. Modifier `client/src/aide/textes.js`, puis `node client/scripts/textes-aide.mjs`.\n\n"
md += "Chaque écran : une bulle du Fou à la 1re ouverture (une seule fois), et un bouton « ? » qui ouvre « Comment ça marche » (3 étapes). Tout est aussi dans Moi → Comment ça marche.\n\n"
for (const [id, a] of Object.entries(AIDES)) {
  md += `## ${a.titre} · \`${id}\`\n**Bulle du Fou (1re ouverture)** : « ${a.bulle} »\n\n`
  a.etapes.forEach((e, i) => { md += `${i + 1}. ${e}\n` })
  md += "\n"
}
md += "## Les « ? » de la page abonnements\n"
for (const [id, t] of Object.entries(AVANTAGES)) md += `- **${id}** : ${t}\n`
writeFileSync(new URL("../../TEXTES.md", import.meta.url), md)
console.log("TEXTES.md écrit")
