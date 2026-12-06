// Génère TEXTES-FOU.md à partir de src/fou/repliques.js (la seule source).
import { writeFileSync } from "node:fs"
import { REPLIQUES, SITUATIONS } from "../src/fou/repliques.js"
const total = Object.values(REPLIQUES).flat().length
let md = `# TEXTES DU FOU — ${total} répliques\n\n> Fichier généré : ne pas modifier ici. Modifier \`client/src/fou/repliques.js\`, puis \`node client/scripts/textes-fou.mjs\`.\n\n`
md += "Un bouffon du roi qui charrie comme un pote : 15 mots maximum, idéalement moins de 10.\n"
md += "« Par mes grelots ! » : au plus 1 fois sur 4 interventions (le code y veille).\n\n"
md += "**Règles d'or** : 1. on se moque du coup, jamais de la personne. 2. on félicite aussi. 3. pas de moquerie en examen ni après 3 défaites d'affilée (il encourage). 4. rien de vulgaire, rien sur le corps, l'origine, la religion ou l'intelligence.\n\n"
md += "**Réglage** (Moi → Réglages → Le Fou) : Bavard (tous les 2 coups) · Normal (tous les 3-4 coups) · Discret (grands moments seulement) · Muet.\n\n"
for (const [k, s] of Object.entries(SITUATIONS)) {
  md += `## ${s.titre} · \`${k}\`${s.moqueur ? " · moqueur" : ""}\n`
  REPLIQUES[k].forEach((t, i) => { md += `${i + 1}. ${t}\n` })
  md += "\n"
}
writeFileSync(new URL("../../TEXTES-FOU.md", import.meta.url), md)
console.log(`TEXTES-FOU.md : ${total} répliques`)
