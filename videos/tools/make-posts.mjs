// Textes de publication TikTok / Instagram / YouTube Shorts : node tools/make-posts.mjs → out/posts.json
// Un post par leçon, dans l'ordre de publication conseillé (les plus accrocheurs d'abord).
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const LESSONS = path.join(ROOT, "../client/src/lessons")
const SITE = process.env.SITE_URL || "" // à remplir quand le site sera en ligne

// Les plus connus et les plus courts d'abord : c'est ce qui accroche un nouveau public
const FIRST = [
  "mat-du-berger", "mat-de-legal", "mat-de-l-idiot", "fried-liver", "piege-de-blackburne",
  "gambit-stafford", "piege-englund", "piege-kieninger", "piege-de-l-elephant", "petrov-decouverte",
  "piege-de-lasker", "piege-halosar", "partie-de-l-opera", "partie-immortelle",
]
const TAGS = {
  piege: ["#echecs", "#chess", "#piege", "#echecsfrancais", "#apprendreleschecs"],
  "mat-rapide": ["#echecs", "#chess", "#echecetmat", "#echecsfrancais", "#apprendreleschecs"],
  "partie-celebre": ["#echecs", "#chess", "#histoire", "#echecsfrancais", "#legende"],
}
const OPEN = {
  piege: (l) => `${l.accroche.replace(/\s*[!.]+$/, "")} : ${l.nom.charAt(0).toLowerCase() + l.nom.slice(1)} ♟️`,
  "mat-rapide": (l) => `${l.accroche}. Le ${l.nom.replace(/^Le /i, "").toLowerCase()} en moins d'une minute ♟️`,
  "partie-celebre": (l) => (l.accroche.includes(" : ") ? `${l.nom} (${l.accroche.replace(" : ", ") : ")} 🏆` : `${l.nom} : ${l.accroche} 🏆`),
}

const lessons = fs
  .readdirSync(LESSONS)
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(fs.readFileSync(path.join(LESSONS, f), "utf8")))
const order = [...FIRST.map((id) => lessons.find((l) => l.id === id)).filter(Boolean), ...lessons.filter((l) => !FIRST.includes(l.id)).sort((a, b) => a.ordre - b.ordre)]

const posts = order.map((l, i) => {
  const side = l.couleur === "blancs" ? "les blancs" : "les noirs"
  const caption = [
    OPEN[l.categorie](l),
    "",
    `Tu joues ${side}. L'adversaire fait une erreur… trouve le coup gagnant avant la réponse 👀`,
    "Écris ton coup en commentaire !",
    "",
    SITE ? `La leçon complète et la version lente ×0,5 : ${SITE}/ecole/${l.id}` : "Abonne-toi : un nouveau piège chaque jour 🔔",
    "",
    TAGS[l.categorie].join(" "),
  ].join("\n")
  return {
    rang: i + 1,
    id: l.id,
    video: `out/shorts/${l.id}-short.mp4`,
    titre: `${l.nom} : ${l.accroche}`, // pour YouTube Shorts
    caption,
  }
})
fs.mkdirSync(path.join(ROOT, "out"), { recursive: true })
fs.writeFileSync(path.join(ROOT, "out/posts.json"), JSON.stringify(posts, null, 2))
console.log(posts.length, "posts")
console.log(posts[0].caption)
