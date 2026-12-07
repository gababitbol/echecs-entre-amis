// Rotation de la banque d'accroches de 6 s (devant chaque vidéo réseaux).
// Règles : jamais la même accroche deux vidéos de suite, et chacune au plus 1 fois sur 5 vidéos.
// Historique : videos/accroches-historique.json (une ligne par leçon, dans l'ordre de fabrication).
// Une leçon déjà dans l'historique garde son accroche (on peut refaire la vidéo sans changer d'accroche).
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

export const BANQUE = ["stop", "fin", "interdit", "devine", "defi", "avantapres", "zoom", "chrono", "provoque"]
export const NOMS = { stop: "STOP !", fin: "La fin d'abord", interdit: "Le coup interdit", devine: "Devine ! (A ou B)", defi: "Le Fou contre toi",
  avantapres: "Avant / Après", zoom: "Le piège en 1 image", chrono: "Chrono", provoque: "Le Fou provoque" }
const FICHIER = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "accroches-historique.json")
const FENETRE = 5 // au plus 1 fois sur 5 vidéos → pas dans les 4 précédentes

const lire = () => (fs.existsSync(FICHIER) ? JSON.parse(fs.readFileSync(FICHIER, "utf8")) : { historique: [] })

// impose = accroche demandée (--accroche=…), sinon choix automatique parmi eligibles ; noter = l'écrire dans l'historique
export function choisirAccroche(lecon, eligibles, { impose = null, noter = true } = {}) {
  const h = lire()
  const deja = h.historique.find((x) => x.lecon === lecon)
  let choix = impose
  if (!choix && deja && eligibles.includes(deja.accroche)) choix = deja.accroche
  if (!choix) {
    const autres = h.historique.filter((x) => x.lecon !== lecon)
    const recentes = autres.slice(-(FENETRE - 1)).map((x) => x.accroche)
    const usage = (t) => autres.filter((x) => x.accroche === t).length
    const libres = eligibles.filter((t) => !recentes.includes(t))
    const pool = libres.length ? libres : eligibles.filter((t) => t !== recentes.at(-1))
    if (!pool.length) throw new Error("rotation des accroches : aucune accroche possible pour cette leçon")
    choix = [...pool].sort((a, b) => usage(a) - usage(b) || BANQUE.indexOf(a) - BANQUE.indexOf(b))[0]
  }
  if (noter) {
    if (deja) deja.accroche = choix
    else h.historique.push({ lecon, accroche: choix, date: new Date().toISOString().slice(0, 10) })
    fs.writeFileSync(FICHIER, JSON.stringify(h, null, 1) + "\n")
  }
  return choix
}
