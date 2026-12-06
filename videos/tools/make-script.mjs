// Écrit scripts/<id>.json (texte de la voix off) à partir de la leçon : node tools/make-script.mjs <id> | --all
// La notation (Cxe5, ...dxe5, O-O) est transformée en phrases que la voix peut lire.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const LESSONS = path.join(ROOT, "../client/src/lessons")
const PIECE = { R: "roi", D: "dame", T: "tour", F: "fou", C: "cavalier" }
const PROMO = { D: "dame", T: "tour", F: "fou", C: "cavalier" }

export function spoken(text) {
  return text
    .replace(/\b\d+\.(\.\.)?\s?(?=[RDTFCa-hO])/g, "") // numéros de coups « 3. » ou « 3... »
    .replace(/(\.\.\.|…)(?=[RDTFCa-hO])/g, "")
    .replace(/\bO-O-O\b/g, "grand roque")
    .replace(/\bO-O\b/g, "petit roque")
    .replace(/\b([RDTFC])?([a-h])?([1-8])?(x)?([a-h][1-8])(=([DTFC]))?([+#])?(?=[\s.,;:!?)…]|$)/g, (m, p, f, r, x, to, _q, promo, chk) => {
      if (!p && !x && !promo && !f && !r) return chk ? `${to}${chk === "#" ? ", mat" : ", échec"}` : to
      let s = p ? PIECE[p] : f ? `pion ${f}` : "pion"
      if (p && (f || r)) s += ` ${f ?? ""}${r ?? ""}`
      s += x ? ` prend ${to}` : ` en ${to}`
      if (promo) s += `, promotion en ${PROMO[promo]}`
      if (chk) s += chk === "#" ? ", mat" : ", échec"
      return s
    })
    .replace(/\s+/g, " ")
    .trim()
}

const FINS = JSON.parse(fs.readFileSync(path.join(ROOT, "src/fins.json"), "utf8"))
const tout = () => fs.readdirSync(LESSONS).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort()

// Vidéo vivante : la fin et l'accroche tournent d'une leçon à l'autre (jamais deux fois la même d'affilée).
export function vivant(id, l) {
  const i = tout().indexOf(id)
  const fin = FINS.fins[i % FINS.fins.length]
  const cam = l.couleur === "blancs" ? "les noirs" : "les blancs"
  const styles = ["slam", "question", "stop", "compte"]
  const style = styles[i % styles.length]
  const texte = style === "stop" ? "Ne tombe pas dans ce piège" : style === "question" ? `${l.accroche} ?` : style === "compte" ? "Trois coups. Un piège." : l.accroche
  const outro = spoken(fin.voix.replace("{conclusion}", l.conclusion).replace("{defense}", l.defense).replace("{cam}", cam))
  return { vivant: { accroche: { style, texte }, accrocheShort: { style: styles[(i + 2) % 4], texte: "Ne tombe pas dans ce piège" }, fin: fin.id, voixEdge: true, reactions: {} }, outro }
}

function make(id) {
  const l = JSON.parse(fs.readFileSync(path.join(LESSONS, `${id}.json`), "utf8"))
  const nom = l.nom.charAt(0).toLowerCase() + l.nom.slice(1)
  const pres = /^(le|la|les|l')/i.test(nom) ? `Voici ${nom}.` : `Voici : ${l.nom}.`
  const segments = [{ id: "00-intro", at: "intro", text: spoken(`${l.accroche}. ${pres} ${l.idee}`) }]
  for (const [ply, txt] of Object.entries(l.explications).sort((a, b) => a[0] - b[0]))
    segments.push({ id: String(ply).padStart(2, "0"), at: Number(ply), text: spoken(txt) })
  const cam = l.couleur === "blancs" ? "les noirs" : "les blancs"
  segments.push({
    id: "99-outro",
    at: "outro",
    text: spoken(`À retenir : ${l.conclusion} Et si tu joues ${cam} : ${l.defense} À toi de le rejouer !`),
  })
  const file = path.join(ROOT, "scripts", `${id}.json`)
  const extra = {}
  if (process.argv.includes("--vivant")) {
    const v = vivant(id, l)
    segments[segments.length - 1].text = v.outro
    extra.vivant = v.vivant
  }
  fs.writeFileSync(file, JSON.stringify({ lesson: id, engine: "edge-tts", edgeVoice: "fr-FR-RemyMultilingualNeural", rate: "+10%", segments, ...extra }, null, 2))
  return segments
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = process.argv[2]
  const ids = arg === "--all" ? fs.readdirSync(LESSONS).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)) : [arg]
  for (const id of ids) {
    if (arg === "--all" && fs.existsSync(path.join(ROOT, "scripts", `${id}.json`))) continue // script écrit à la main : on le garde
    make(id)
    console.log("script", id)
  }
}
