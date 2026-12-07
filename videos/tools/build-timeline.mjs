// Construit la timeline d'une vidéo de leçon : node tools/build-timeline.mjs <id-leçon>
// Entrées : client/src/lessons/<id>.json (coups, flèches, erreur)
//           scripts/<id>.json (texte de la voix off, découpé en phrases)
//           public/voices/<id>/*.mp3 (voix ElevenLabs déjà générées)
// Sortie :  src/data/<id>.json (tout ce que la composition Remotion doit savoir)
import fs from "node:fs"
import path from "node:path"
import { execFileSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import { Chess } from "../../server/node_modules/chess.js/dist/esm/chess.js"
import { BANQUE, NOMS, choisirAccroche } from "./accroches-rotation.mjs"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const id = process.argv[2]
// --lent : version ×0,5 — les coups vont deux fois moins vite, la voix garde sa vitesse normale
const TEMPO = process.argv.includes("--lent") ? 2 : 1
// --short : vidéo courte pour TikTok/Reels/Shorts (accroche → avance rapide → erreur → « à toi » → solution)
const SHORT = process.argv.includes("--short")
const outId = SHORT ? `${id}-short` : TEMPO > 1 ? `${id}-lent` : id
if (!id) throw new Error("usage : node tools/build-timeline.mjs <id-leçon>")

const lesson = JSON.parse(fs.readFileSync(path.join(ROOT, "../client/src/lessons", `${id}.json`), "utf8"))
const script = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts", `${id}.json`), "utf8"))
const FPS = 30

const duration = (file) =>
  Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString())

// Aligne les mots du texte (avec ponctuation) sur les mots minutés renvoyés par la voix
const norm = (w) => w.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "")
function align(text, timed) {
  const out = []
  let j = 0
  for (const w of text.split(/\s+/).filter(Boolean)) {
    const n = norm(w)
    if (!n || j >= timed.length) {
      const prev = out[out.length - 1]
      out.push({ w, s: prev?.s ?? 0, e: prev?.e ?? 0 })
      continue
    }
    const s = timed[j].start
    let got = ""
    let e = timed[j].end
    while (j < timed.length && got.length < n.length) {
      got += norm(timed[j].text)
      e = timed[j].end
      j++
    }
    out.push({ w, s, e })
  }
  return out
}

const voices = {}
for (const s of script.segments) {
  const file = path.join(ROOT, "public/voices", id, `${s.id}.mp3`)
  if (!fs.existsSync(file)) throw new Error(`voix manquante : ${file}`)
  const wf = file.replace(/\.mp3$/, ".words.json")
  const words = fs.existsSync(wf) ? align(s.text, JSON.parse(fs.readFileSync(wf, "utf8"))) : null
  voices[String(s.at)] = { id: s.id, text: s.text, src: `voices/${id}/${s.id}.mp3`, dur: duration(file), words }
}

// ---- Pièces avec identité stable (pour les faire glisser d'une case à l'autre)
const chess = new Chess()
const pieces = []
for (const row of chess.board()) for (const p of row) if (p) pieces.push({ id: `${p.color}${p.type}-${p.square}`, color: p.color, type: p.type, square: p.square })
const at = new Map(pieces.map((p) => [p.square, p.id]))

const FR = { K: "R", Q: "D", R: "T", B: "F", N: "C" }
const label = (san, i) => `${Math.floor(i / 2) + 1}${i % 2 ? "…" : "."} ${san.replace(/[KQRBN]/g, (c) => FR[c])}`

const NOM = { k: "Le roi", q: "La dame", r: "La tour", b: "Le fou", n: "Le cavalier", p: "Le pion" }
const NOM_PRIS = { k: "le roi", q: "la dame", r: "la tour", b: "le fou", n: "le cavalier", p: "le pion" }
function describe(m) {
  if (m.isKingsideCastle()) return "Petit roque"
  if (m.isQueensideCastle()) return "Grand roque"
  let d = m.captured ? `${NOM[m.piece]} prend ${NOM_PRIS[m.captured]} en ${m.to}` : `${NOM[m.piece]} va en ${m.to}`
  if (m.promotion) d += ` et devient ${NOM_PRIS[m.promotion]}`
  return d
}

const plies = lesson.coups.map((san, i) => {
  const m = chess.move(san)
  const moves = [{ id: at.get(m.from), from: m.from, to: m.to }]
  let removed = null
  let removedSquare = m.captured ? m.to : null
  if (m.isEnPassant()) {
    const sq = m.to[0] + m.from[1]
    removedSquare = sq
    removed = at.get(sq)
    at.delete(sq)
  } else if (m.captured) removed = at.get(m.to)
  at.set(m.to, at.get(m.from))
  at.delete(m.from)
  if (m.isKingsideCastle() || m.isQueensideCastle()) {
    const r = m.color === "w" ? "1" : "8"
    const [rf, rt] = m.isKingsideCastle() ? [`h${r}`, `f${r}`] : [`a${r}`, `d${r}`]
    moves.push({ id: at.get(rf), from: rf, to: rt })
    at.set(rt, at.get(rf))
    at.delete(rf)
  }
  let king = null
  if (chess.inCheck()) for (const row of chess.board()) for (const p of row) if (p?.type === "k" && p.color === chess.turn()) king = p.square
  return {
    san: m.san,
    label: label(m.san, i),
    desc: describe(m),
    color: m.color,
    piece: m.piece,
    captured: m.captured ?? null,
    moves,
    removed,
    removedSquare,
    promotion: m.promotion ? { id: moves[0].id, type: m.promotion } : null,
    capture: !!m.captured,
    check: chess.inCheck(),
    mate: chess.isCheckmate(),
    king,
    arrows: (lesson.fleches[String(i)] ?? []).map((a) => [a.slice(0, 2), a.slice(2, 4)]),
    mark: i === lesson.erreur ? "??" : lesson.erreur !== undefined && i === lesson.erreur + 1 ? "!" : null,
  }
})

// ---- Minutage (en secondes, converti en images à la fin)
const VOICE_AT = 1.05 * TEMPO // la voix parle une fois la pièce arrivée
const THINK = 3.4 + (TEMPO - 1) * 1.5 // pause « Trouve le coup ! » avant le coup gagnant
// durée réellement parlée (sans le silence à la fin du mp3)
const speech = (v) => (v.words?.length ? Math.min(v.dur, v.words[v.words.length - 1].e + 0.15) : v.dur)
let t = 0
const scenes = {}
const voiceTrack = []
// voix isolée (accroche, phrases communes) → même forme que les voix de la leçon
// En vidéo courte, la voix ElevenLabs (Hugo) dans public/voices-hugo/ si elle existe
const VIVANT = script.vivant
// Accroche de 6 s devant la vidéo réseaux : --accroche=<type de la banque>, sinon choisie par la rotation
// (tools/accroches-rotation.mjs, notée dans accroches-historique.json ; --sans-noter pour un essai). --accroche=aucune : pas d'accroche.
// (elle remplace alors la réplique d'ouverture vivant.fouAccroche : le Fou est déjà là dès l'image 0).
const ACC_ARG = process.argv.find((a) => a.startsWith("--accroche="))?.split("=")[1]
const TRANSITION_IMG = 78 // = TRANSITION dans src/Accroches.tsx (fige 30 + rembobine 30 + fondu 18)
let accrocheLien = null
if (ACC_ARG && ACC_ARG !== "aucune" && ACC_ARG !== "auto" && !BANQUE.includes(ACC_ARG)) throw new Error(`--accroche : ${ACC_ARG} inconnue (${BANQUE.join(", ")})`)
const ACC = SHORT && VIVANT?.pas && ACC_ARG !== "aucune" ? ACC_ARG ?? "auto" : null
function line(rel) {
  // vidéo vivante : ses propres phrases (« -vivant »), et la même voix partout
  if (VIVANT && fs.existsSync(path.join(ROOT, "public", `${rel}-vivant.mp3`))) rel = `${rel}-vivant`
  const hugo = rel.replace(/^voices\//, "voices-hugo/")
  if (SHORT && !VIVANT?.voixEdge && fs.existsSync(path.join(ROOT, "public", `${hugo}.mp3`))) rel = hugo
  const file = path.join(ROOT, "public", `${rel}.mp3`)
  const text = fs.readFileSync(path.join(ROOT, "public", `${rel}.txt`), "utf8")
  const words = align(text, JSON.parse(fs.readFileSync(path.join(ROOT, "public", `${rel}.words.json`), "utf8")))
  return { text, src: `${rel}.mp3`, dur: duration(file), words }
}
const say = (v, at, extra = {}) => voiceTrack.push({ src: v.src, start: at, dur: v.dur, text: v.text, words: v.words, ...extra })

const PAS = VIVANT?.pas
const fouVoix = {} // coup → réplique du Fou avec sa voix (pas à pas)
if (PAS) {
  // Pas à pas (vidéo réseaux ET site, voix Hugo partout) : accroche 3-4 s, puis CHAQUE coup lentement :
  // la flèche apparaît, la pièce glisse, la voix dit en une phrase pourquoi (≥ 3 s par coup, nom du coup en gros).
  // Avant le coup clé : « Et là… regarde bien. » + 1,5 s de pause sur la position. Puis le mat et la fin.
  const hugo = (nom) => {
    const rel = `voices-hugo/${id}/${nom}`
    const file = path.join(ROOT, "public", `${rel}.mp3`)
    if (!fs.existsSync(file)) throw new Error(`voix Hugo manquante : ${file}`)
    const text = fs.readFileSync(path.join(ROOT, "public", `${rel}.txt`), "utf8")
    const words = align(text, JSON.parse(fs.readFileSync(path.join(ROOT, "public", `${rel}.words.json`), "utf8")))
    return { text, src: `${rel}.mp3`, dur: duration(file), words }
  }
  // le Fou a sa propre voix (« Fou du Roi ») : ses répliques sont dans public/voices-fou/<leçon>/ ou _common/
  const fou = (nom) => {
    for (const d of [id, "_common"]) {
      const rel = `voices-fou/${d}/${nom}.mp3`
      if (fs.existsSync(path.join(ROOT, "public", rel))) return { src: rel, dur: duration(path.join(ROOT, "public", rel)) }
    }
    throw new Error(`voix du Fou manquante : ${nom}`)
  }
  const MIN = SHORT ? PAS.minShort ?? 3 : PAS.minSite ?? 3.6
  const ARRIVE_S = 44 / FPS // flèche 22 images + glissé 22 images (Board.T en mode pas à pas)
  // Le Fou ouvre la vidéo (dans les 3 premières secondes) : il saute dans la bande du haut et se moque du piège,
  // avec SA voix ; l'accroche d'Hugo vient juste après. Modèle obligatoire pour toutes les vidéos (vivant.fouAccroche).
  let h0 = 0.2
  if (VIVANT.fouAccroche && !ACC) {
    const fv = fou(VIVANT.fouAccroche.voix)
    fouVoix.accroche = { src: fv.src, start: 0.35, dur: fv.dur }
    h0 = 0.35 + fv.dur + 0.2
  }
  // Après l'accroche de 6 s : le Fou fait le lien pendant la transition (1,2 s), sa réplique déborde un peu
  // sur la leçon ; Hugo enchaîne avec « On reprend depuis le début. » puis son accroche habituelle.
  if (ACC) {
    const lien = fou("on-rembobine-lien")
    accrocheLien = { src: lien.src, dur: lien.dur }
    const finFou = (2 + lien.dur * FPS - TRANSITION_IMG) / FPS // fin de la réplique, en secondes de leçon
    const reprend = line("voices/_common/on-reprend")
    say(reprend, Math.max(0.15, finFou + 0.2))
    h0 = Math.max(0.15, finFou + 0.2) + reprend.dur + 0.15
  }
  const hook = hugo("pas-hook")
  say(hook, h0)
  scenes.boardStart = 0
  t = h0 + speech(hook) + 0.3
  scenes.introFin = t
  scenes.voixIntro = { start: h0, dur: speech(hook) }
  for (const [i, p] of plies.entries()) {
    if (i === PAS.cle) {
      const v = hugo("pas-piege")
      scenes.piege = t
      say(v, t + 0.2)
      t += 0.2 + speech(v) + (SHORT ? 1 : 1.5) // pause sur la position (1 s en réseaux)
    }
    p.start = t
    const v = PAS.coups[String(i)] ? hugo(`pas-${String(i).padStart(2, "0")}`) : null
    // site : la voix attend que la pièce soit posée ; réseaux : elle parle pendant que la flèche apparaît
    const VOIX = SHORT ? 0.35 : ARRIVE_S + 0.15
    const QUEUE = SHORT ? 0.2 : 0.5
    if (v) say(v, t + VOIX, { ply: i })
    const parle = VOIX + (v ? speech(v) : 0) // fin de l'explication d'Hugo
    // Hugo explique, puis le Fou saute dans la bande du haut et commente avec SA voix
    let fin = parle
    const R = VIVANT.reactions?.[String(i)]
    if (R?.voix && !(VIVANT.gros ?? {})[String(i)] && !(SHORT && R.reseaux === false)) {
      const fv = fou(R.voix), at = Math.max(parle + 0.15, ARRIVE_S + 0.45)
      fouVoix[i] = { src: fv.src, start: t + at, dur: fv.dur }
      fin = at + fv.dur
    }
    p.hold = Math.max(MIN * TEMPO, fin + (fin > parle && SHORT ? 0.15 : QUEUE))
    // on ralentit encore pendant le piège (réseaux : seulement sur le coup clé, pour tenir en 60 s)
    if (i >= PAS.cle && (!SHORT || i === PAS.cle)) p.hold += SHORT ? 0.2 : 0.4
    if (p.mate) p.hold = Math.max(p.hold, parle + (SHORT ? 1.2 : 1.8), fin + (SHORT ? 0.2 : 0.6))
    t += p.hold
  }
  scenes.outroStart = t
  const outro = SHORT ? line("voices/_common/outro") : hugo("pas-outro")
  say(outro, t + (SHORT ? 0.3 : 0.5))
  t += (SHORT ? 0.3 : 0.5) + speech(outro) + (SHORT ? 0.9 : 2)
} else if (SHORT) {
  const lv = (i) => {
    const v = voices[String(i)]
    if (!v) return null
    const h = path.join(ROOT, "public/voices-hugo", id, `${v.id}.mp3`)
    return fs.existsSync(h) && !VIVANT?.voixEdge ? line(`voices/${id}/${v.id}`) : v
  }
  const E = lesson.erreur
  const hook = line(`voices/${id}/hook`)
  if (VIVANT) {
    // début lent : position immobile + enjeu en gros, la voix pose le contexte, AUCUN coup avant la fin de la phrase
    say(hook, 0.6)
    scenes.boardStart = 0
    t = Math.max(1.6, 0.6 + speech(hook) + 0.5)
    scenes.introFin = t
    scenes.voixIntro = { start: 0.6, dur: speech(hook) }
  } else {
    say(hook, 0.25)
    scenes.boardStart = 0.4
    t = 0.7
  }
  // avance rapide jusqu'à l'erreur (pendant l'accroche) ; en vidéo vivante, après le contexte
  const fast = VIVANT ? 0.55 : Math.min(0.6, Math.max(0.22, 5.5 / Math.max(1, E)))
  for (const [i, p] of plies.entries()) {
    if (i < E) {
      p.start = t
      // le coup qui tend le piège : 2,6 s (le temps de lire « PIÈGE ! »)
      p.hold = VIVANT && i === E - 1 ? 2.6 : fast
    } else if (i === E) {
      if (!VIVANT) t = Math.max(t, 0.25 + speech(hook) - 0.2)
      p.start = t
      const v = line("voices/_common/erreur")
      say(v, t + 0.9, { ply: i })
      p.hold = 0.9 + speech(v) + 0.5
    } else if (i === E + 1) {
      const think = line("voices/_common/think")
      p.think = t
      say(think, t + 0.2)
      t += 0.2 + speech(think) + 1.2
      p.start = t
      const v = lv(i)
      if (v) say(v, t + VOICE_AT, { ply: i })
      p.hold = v ? VOICE_AT + speech(v) + 0.4 : 1.6
    } else {
      p.start = t
      const last = i === plies.length - 1
      const v = last ? lv(i) : null
      if (v) say(v, t + VOICE_AT, { ply: i })
      p.hold = v ? VOICE_AT + speech(v) + 0.4 : 0.9
      if (p.mate || last) p.hold = Math.max(p.hold, VOICE_AT + (v ? speech(v) : 0) + 1.6)
    }
    t += p.hold
  }
  scenes.outroStart = t
  const outro = line("voices/_common/outro")
  say(outro, t + 0.5)
  t += 0.5 + speech(outro) + 1.4
} else {
  const intro = voices.intro
  t = 0.4
  if (VIVANT && intro) {
    // début lent : la position est là dès la 1re image, immobile, pendant que la voix pose le contexte
    scenes.boardStart = 0
    voiceTrack.push({ src: intro.src, start: 0.6, dur: intro.dur, text: intro.text, words: intro.words })
    t = Math.max(1.6, 0.6 + speech(intro) + 0.6)
    scenes.introFin = t
    scenes.voixIntro = { start: 0.6, dur: speech(intro) }
  } else if (intro) {
    voiceTrack.push({ src: intro.src, start: t + 0.5, dur: intro.dur, text: intro.text, words: intro.words })
    t += 0.5 + speech(intro) + 0.6
  }
  if (scenes.boardStart === undefined) scenes.boardStart = t
  for (const [i, p] of plies.entries()) {
    if (lesson.erreur !== undefined && i === lesson.erreur + 1) {
      p.think = t
      t += THINK
    }
    p.start = t
    const v = voices[String(i)]
    if (v) {
      voiceTrack.push({ src: v.src, start: t + VOICE_AT, dur: v.dur, text: v.text, ply: i, words: v.words })
      p.hold = VOICE_AT + speech(v) + 0.55 * TEMPO
    } else p.hold = (VIVANT && lesson.erreur !== undefined && i >= lesson.erreur - 1 ? 1.9 : 1.5) * TEMPO
    if (p.mate) p.hold = Math.max(p.hold, VOICE_AT + (v ? speech(v) : 0) + 1.8 * TEMPO)
    t += p.hold
  }
  scenes.outroStart = t
  const outro = voices.outro
  if (outro) {
    voiceTrack.push({ src: outro.src, start: t + 0.6, dur: outro.dur, text: outro.text, words: outro.words })
    t += 0.6 + speech(outro) + 2
  } else t += 3
}

const f = (s) => Math.round(s * FPS)
const data = {
  id: outId,
  tempo: TEMPO,
  short: SHORT || undefined,
  pas: PAS ? true : undefined,
  fps: FPS,
  durationInFrames: f(t),
  meta: {
    nom: lesson.nom,
    accroche: lesson.accroche,
    categorie: lesson.categorie,
    couleur: lesson.couleur,
    ouverture: lesson.ouverture,
    fin: lesson.fin,
    conclusion: lesson.conclusion,
    defense: lesson.defense,
  },
  scenes: { boardStart: f(scenes.boardStart), outroStart: f(scenes.outroStart) },
  pieces,
  plies: plies.map((p) => ({ ...p, start: f(p.start), hold: f(p.hold), think: p.think === undefined ? undefined : f(p.think) })),
  voices: voiceTrack.map((v) => ({ ...v, start: f(v.start), dur: f(v.dur), words: v.words?.map((w) => ({ w: w.w, s: f(w.s), e: f(w.e) })) })),
}
if (VIVANT) {
  const E = lesson.erreur ?? 0
  const ARR = PAS ? 44 : 26 // la pièce est arrivée ≈ 26 images après le début du coup (44 en pas à pas)
  const ok = (i) => PAS || !SHORT || Number(i) >= E - 1
  // le Fou et les gros textes partagent la bande du haut : pas de réaction sur un coup qui a déjà un gros texte
  const libre = (i) => !(VIVANT.gros ?? {})[i]
  const fin = (i) => data.plies[Number(i)].start + Math.min(data.plies[Number(i)].hold, 75)
  data.vivant = {
    titre: VIVANT.titre,
    enjeu: SHORT ? VIVANT.enjeuShort ?? VIVANT.enjeu : VIVANT.enjeu,
    piege: scenes.piege !== undefined ? f(scenes.piege) : undefined,
    introFin: scenes.introFin !== undefined ? f(scenes.introFin) : undefined,
    voixIntro: scenes.voixIntro ? { start: f(scenes.voixIntro.start), dur: f(scenes.voixIntro.dur) } : undefined,
    gros: Object.entries(VIVANT.gros ?? {}).filter(([i]) => ok(i)).map(([i, texte]) => ({ at: data.plies[Number(i)].start + ARR - 4, fin: fin(i), texte })),
    fin: VIVANT.fin,
    etapes: VIVANT.etapes,
    question: VIVANT.question,
    defi: VIVANT.defi,
    // le Fou débarque un peu après l'arrivée de la pièce
    reactions: [
      // le Fou dans l'accroche : il atterrit tout de suite (image 0), parle à 0,35 s
      ...(VIVANT.fouAccroche && fouVoix.accroche
        ? [{ at: 0, accroche: true, texte: VIVANT.fouAccroche.texte, tete: VIVANT.fouAccroche.tete, cote: VIVANT.fouAccroche.cote,
            voix: { src: fouVoix.accroche.src, start: f(fouVoix.accroche.start), dur: f(fouVoix.accroche.dur) },
            duree: f(fouVoix.accroche.start + fouVoix.accroche.dur) + 16 }]
        : []),
      ...Object.entries(VIVANT.reactions ?? {}).filter(([i, r]) => ok(i) && libre(i) && !(SHORT && r.reseaux === false)).map(([i, r]) => {
      const x = typeof r === "string" ? { texte: r } : r
      // il atterrit ≈ 0,45 s avant de parler (et jamais avant que la pièce soit posée)
      const at = Math.max(data.plies[Number(i)].start + ARR, fouVoix[i] ? f(fouVoix[i].start) - 14 : 0)
      const v = fouVoix[i] ? { src: fouVoix[i].src, start: f(fouVoix[i].start), dur: f(fouVoix[i].dur) } : undefined
      // il reste au moins 72 images, et jusqu'à la fin de sa réplique + 2/3 s
      return { at, texte: x.texte, tete: x.tete, cote: x.cote, voix: v, duree: v ? Math.max(72, v.start + v.dur + 20 - at) : undefined }
    })],
  }
}
if (ACC) {
  // positions de départ, puis après chaque coup (pour le rembobinage et la position du STOP)
  const g = new Chess()
  const snap = () => Object.fromEntries(g.board().flat().filter(Boolean).map((x) => [x.square, x.color + x.type.toUpperCase()]))
  const positions = [snap()]
  for (const p of plies) { g.move(p.san); positions.push(snap()) }
  const roi = g.board().flat().find((x) => x && x.type === "k" && x.color === g.turn())
  const E = plies.findIndex((p) => p.mark === "??")
  const A6 = VIVANT.accroche6s ?? {}
  const pub = (rel) => ({ src: rel, dur: duration(path.join(ROOT, "public", rel)) })
  const voixFou = (nom) => [id, "_common"].map((d) => `voices-fou/${d}/${nom}.mp3`).find((rel) => fs.existsSync(path.join(ROOT, "public", rel)))
  const mate = g.isCheckmate()
  const coup = (k) => plies[k]?.moves[0]
  // la pièce qui va tout détruire : celle qui donne le dernier coup, retrouvée à sa case d'avant l'erreur
  let heros = null
  if (E >= 0) {
    let sq = coup(plies.length - 1).to
    for (let k = plies.length - 1; k >= E; k--) if (coup(k).to === sq) sq = coup(k).from
    const pc = positions[E][sq]
    const NOM = { P: "Ce pion", N: "Ce cavalier", B: "Ce fou", R: "Cette tour", Q: "Cette dame", K: "Ce roi" }
    if (pc) heros = { sq, nom: NOM[pc[1]] }
  }
  // DEVINE ! : l'autre coup proposé (vivant.accroche6s.devine, sinon reprendre la pièce qui vient de bouger, sinon une prise)
  let autre = null
  if (E >= 0) {
    const g2 = new Chess()
    for (const p of plies.slice(0, E)) g2.move(p.san)
    const legaux = g2.moves({ verbose: true }).filter((m) => !(m.from === coup(E).from && m.to === coup(E).to))
    const m = (A6.devine && legaux.find((x) => x.san === A6.devine)) || legaux.find((x) => E > 0 && x.to === coup(E - 1).to) || legaux.find((x) => x.captured) || legaux[0]
    if (m) autre = { from: m.from, to: m.to }
  }
  const voixType = (t) => (t === "stop" ? voixFou("stop") : t === "fin" ? voixFou("on-rembobine") : `voices-fou/accroches/${t}.mp3`)
  const ok = (t) => {
    if (!fs.existsSync(path.join(ROOT, "public", voixType(t) ?? "-"))) return false
    if (t === "fin" || t === "avantapres") return true
    if (E < 0) return false
    if (t === "stop") return !!A6.stop
    if (t === "devine") return !!autre
    if (t === "zoom") return !!heros
    if (t === "chrono") return mate && !!coup(E + 1)
    return true
  }
  const eligibles = BANQUE.filter(ok)
  if (ACC !== "auto" && !ok(ACC)) throw new Error(`accroche ${ACC} impossible pour ${id} (coup « ?? », texte STOP ou voix manquants)`)
  const TYPE = choisirAccroche(id, eligibles, { impose: ACC === "auto" ? null : ACC, noter: !process.argv.includes("--sans-noter") })
  data.accroche = {
    type: TYPE,
    duree: 6 * FPS,
    positions,
    flip: lesson.couleur === "noirs" || data.meta.couleur === "noirs",
    mat: roi?.square ?? "e8",
    coups: Math.ceil(plies.length / 2),
    stop: E >= 0 ? { idx: E, from: coup(E).from, to: coup(E).to, texte: TYPE === "stop" ? A6.stop.replace(/ ([!?])/g, "\u00a0$1") : "" } : undefined,
    autre: autre ?? undefined,
    heros: heros ?? undefined,
    gagne: coup(E + 1) ? { from: coup(E + 1).from, to: coup(E + 1).to } : undefined,
    voix: pub(voixType(TYPE)),
    lien: accrocheLien ?? undefined,
  }
  console.log(`accroche « ${NOMS[TYPE]} » (6 s) devant la vidéo`)
}
fs.mkdirSync(path.join(ROOT, "src/data"), { recursive: true })
fs.writeFileSync(path.join(ROOT, "src/data", `${outId}.json`), JSON.stringify(data, null, 1))
if (PAS) console.log(`accroche ${scenes.introFin.toFixed(1)} s, piège à ${scenes.piege?.toFixed(1)} s, fin à ${scenes.outroStart.toFixed(1)} s`)
console.log(`${outId} : ${(t).toFixed(1)} s, ${plies.length} coups, ${voiceTrack.length} phrases`)
