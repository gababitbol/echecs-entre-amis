// « Le Fou analyse tes parties » : calculs purs (sans écran ni Stockfish → testables à part).
// Entrée : les parties de /api/parties + les notes de chaque position (vues des blancs).
// Sortie : les coups du joueur classés, les 9 détecteurs d'erreurs récurrentes, le rapport.
import { Chess } from "chess.js"
import { motifsDuCoup } from "../tactique.js"

export const PLY_MAX = 120 // on analyse les coups du joueur jusqu'au coup 60
const BORNE = 1000 // un mat compte pour ±1000 centipions

// note : { cp, mate } vue des blancs (mate = N > 0 : les blancs matent en N ; < 0 : les noirs)
export const enCentipions = (n) => (n == null ? null : n.mate != null ? (n.mate > 0 ? BORNE : -BORNE) : Math.max(-BORNE, Math.min(BORNE, n.cp ?? 0)))
const pourMoi = (cp, moi) => (cp == null ? null : moi === "w" ? cp : -cp)

export function classe(perte) {
  if (perte >= 300) return "gaffe"
  if (perte >= 100) return "erreur"
  if (perte >= 50) return "imprecision"
  return "bon"
}

// Précision d'un coup (formule de type Lichess, à partir des chances de gain)
const chances = (cp) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1)
export function precisionCoup(avant, apres) {
  const p = 103.1668 * Math.exp(-0.04354 * Math.max(0, chances(avant) - chances(apres))) - 3.1669
  return Math.max(0, Math.min(100, p))
}

// Les positions d'une partie (FEN avant chaque demi-coup) + les coups (SAN, UCI)
export function positions(partie) {
  const g = new Chess()
  const out = []
  for (const san of partie.coups.slice(0, PLY_MAX + 1)) {
    const fen = g.fen()
    let m
    try { m = g.move(san) } catch { break }
    out.push({ fen, san: m.san, uci: m.from + m.to + (m.promotion ?? ""), piece: m.piece, captured: m.captured ?? null, color: m.color, castle: m.isKingsideCastle() || m.isQueensideCastle() })
  }
  out.push({ fen: g.fen(), fin: true })
  return out
}

// Positions à faire noter par Stockfish. Sans notes Lichess : toutes. Avec : seulement celles où il faut
// le meilleur coup (après une perte, ou quand l'adversaire vient de laisser quelque chose), et les notes manquantes.
export function positionsANoter(partie, pos, notesLichess) {
  const besoin = []
  const moi = partie.couleur
  if (!notesLichess) return pos.map((_, i) => i) // toutes, y compris la position finale
  for (let i = 0; i < pos.length - 1; i++) {
    if (pos[i].color !== moi) continue
    const av = pourMoi(enCentipions(notesLichess[i]), moi)
    const ap = pourMoi(enCentipions(notesLichess[i + 1]), moi)
    const avAdv = i > 0 ? pourMoi(enCentipions(notesLichess[i - 1]), moi) : null
    if (av == null || ap == null) besoin.push(i, i + 1) // note manquante chez Lichess : Stockfish la calcule
    else if (av - ap >= 50) besoin.push(i, i + 1) // dès l'imprécision : tout exemple montré a son bon coup
    else if (av != null && avAdv != null && av - avAdv >= 200) besoin.push(i)
    else if (notesLichess[i]?.mate != null) besoin.push(i)
  }
  return [...new Set(besoin)].filter((i) => i < pos.length)
}

// Notes Lichess (évaluation après chaque demi-coup) → note de chaque position, vue des blancs
export function notesDepuisLichess(evals, n) {
  if (!evals) return null
  // evals[i] = note après le demi-coup i ({ cp } ou { mate }), vue des blancs
  return [{ cp: 20 }, ...Array.from({ length: n }, (_, i) => evals[i] ?? null)]
}

// Les coups du joueur, avec leur perte. notes[i] = { cp, mate, best } vue des blancs pour la position i.
export function coupsDuJoueur(partie, pos, notes) {
  const moi = partie.couleur
  const out = []
  for (let i = 0; i < pos.length - 1; i++) {
    const p = pos[i]
    if (p.color !== moi || i >= PLY_MAX) continue
    const av = pourMoi(enCentipions(notes[i]), moi)
    const ap = pourMoi(enCentipions(notes[i + 1]), moi)
    if (av == null || ap == null) continue
    const perte = Math.max(0, av - ap)
    const mateAvant = notes[i]?.mate != null && Math.sign(notes[i].mate) === (moi === "w" ? 1 : -1) ? Math.abs(notes[i].mate) : null
    const mateApres = notes[i + 1]?.mate != null && Math.sign(notes[i + 1].mate) === (moi === "w" ? 1 : -1) ? Math.abs(notes[i + 1].mate) : null
    out.push({
      ply: i, numero: Math.floor(i / 2) + 1, fen: p.fen, san: p.san, uci: p.uci, piece: p.piece, captured: p.captured, castle: p.castle,
      best: notes[i]?.best ?? null, cpAvant: av, cpApres: ap, perte, classe: classe(perte),
      precision: precisionCoup(av, ap), mateAvant, mateApres,
      // ce que l'adversaire peut faire de mieux juste après (pour « en prise » et « fourchettes »)
      fenApres: pos[i + 1].fen, bestAdverse: notes[i + 1]?.best ?? null,
      // l'adversaire vient-il de laisser quelque chose ? (note avant son coup, vue par moi)
      cpAvantAdverse: i > 0 ? pourMoi(enCentipions(notes[i - 1]), moi) : null,
      horloge: partie.horloges?.[i] ?? null,
    })
  }
  return out
}

// ---------- Les 9 détecteurs ----------
const prise = (fen, uci) => {
  if (!uci) return null
  const c = new Chess(fen).get(uci.slice(2, 4))
  return c && c.type !== "p" ? c.type : null
}
const exemple = (partie, c, extra = {}) => ({ partieId: partie.id, url: partie.url, numero: c.numero, fen: c.fen, joue: c.uci, san: c.san, bon: c.best, perte: c.perte, ...extra })

export const DETECTEURS = [
  {
    id: "enPrise", nom: "Pièces laissées en prise",
    // après mon coup, le meilleur coup adverse prend une pièce et je perds ≥ 200
    occurrences: (partie, coups) => coups.filter((c) => c.perte >= 200 && prise(c.fenApres, c.bestAdverse)).map((c) => exemple(partie, c, { adverse: c.bestAdverse })),
  },
  {
    id: "cadeaux", nom: "Cadeaux pas ramassés",
    occurrences: (partie, coups) => coups.filter((c) => c.cpAvantAdverse != null && c.cpAvant - c.cpAvantAdverse >= 200 && c.best && c.uci !== c.best && prise(c.fen, c.best) && c.perte >= 150).map((c) => exemple(partie, c)),
  },
  {
    id: "fourchettes", nom: "Fourchettes subies",
    occurrences: (partie, coups) => coups.filter((c) => c.perte >= 200 && c.bestAdverse && motifsDuCoup(c.fenApres, c.bestAdverse).includes("fourchette")).map((c) => exemple(partie, c, { adverse: c.bestAdverse })),
  },
  {
    id: "matsRates", nom: "Mats ratés",
    occurrences: (partie, coups) => coups.filter((c) => c.mateAvant != null && c.mateAvant <= 3 && c.uci !== c.best && !c.san?.endsWith("#") && !(c.mateApres != null && c.mateApres < c.mateAvant)).map((c) => exemple(partie, c, { mat: c.mateAvant })),
  },
  {
    id: "dameTot", nom: "Dame sortie trop tôt",
    occurrences: (partie, coups) => {
      const dame = coups.filter((c) => c.piece === "q" && c.numero < 12)
      if (!dame.length || dame[0].numero >= 6 || dame.length < 3) return []
      return [exemple(partie, dame[2])]
    },
  },
  {
    id: "roiCentre", nom: "Roi resté au centre",
    occurrences: (partie, coups) => {
      if (coups.some((c) => c.castle && c.numero <= 15)) return []
      const au15 = coups.find((c) => c.numero === 15)
      if (!au15) return []
      const roi = new Chess(au15.fen).board().flat().find((x) => x?.type === "k" && x.color === partie.couleur)
      if (!roi || !["e1", "d1", "e8", "d8"].includes(roi.square)) return []
      const err = coups.find((c) => c.numero > 15 && c.numero <= 25 && c.perte >= 100)
      return err ? [exemple(partie, err)] : []
    },
  },
  {
    id: "ouverture", nom: "Ouverture qui coûte cher",
    occurrences: (partie, coups) => {
      const debut = coups.filter((c) => c.numero < 12)
      const total = debut.reduce((s, c) => s + Math.min(c.perte, 500), 0)
      if (total < 150) return []
      const pire = debut.reduce((a, b) => (b.perte > a.perte ? b : a))
      return [exemple(partie, pire, { ouverture: partie.ouverture ?? "Ouverture inconnue", total })]
    },
  },
  {
    id: "envolees", nom: "Parties gagnées qui s'envolent",
    occurrences: (partie, coups) => {
      if (partie.resultat === "gagne") return []
      const haut = coups.find((c) => c.cpAvant >= 300)
      if (!haut) return []
      const chute = coups.filter((c) => c.ply >= haut.ply).reduce((a, b) => (!a || b.perte > a.perte ? b : a), null)
      return chute ? [exemple(partie, chute, { max: haut.cpAvant })] : []
    },
  },
  {
    id: "chrono", nom: "Panique au chrono",
    occurrences: (partie, coups) => {
      if (!partie.horloges || !partie.tempsInitial) return []
      const peu = partie.tempsInitial * 0.1
      return coups.filter((c) => c.horloge != null && c.horloge < peu && c.perte >= 100).map((c) => exemple(partie, c, { reste: Math.round(c.horloge) }))
    },
  },
]

// ---------- Le rapport ----------
const EXPLICATIONS = {
  enPrise: [
    "Après certains de tes coups, une de tes pièces reste sans protection. L'adversaire n'a plus qu'à la manger.",
    "Tu joues ton idée, mais tu oublies de regarder ce qui est attaqué. Avant chaque coup : « qu'est-ce qui peut être pris ? »",
    "Tes pièces se promènent sans garde du corps. Un seul coup d'œil avant de jouer suffit souvent.",
  ],
  cadeaux: [
    "Ton adversaire t'offre du matériel… et tu ne le prends pas. Regarde toujours ce qui est gratuit.",
    "Des pièces t'attendent, et tu passes à côté. Avant de jouer, cherche d'abord les captures.",
    "L'adversaire se trompe, mais tu ne punis pas. Pense « échecs, prises, menaces » à chaque coup.",
  ],
  fourchettes: [
    "Tu laisses tes pièces sur des cases où un seul coup adverse en attaque deux. Méfie-toi surtout des cavaliers.",
    "Plusieurs fois, un seul coup adverse a attaqué deux de tes pièces. Évite de mettre roi, dame et tour à portée d'une même pièce.",
    "Les fourchettes te coûtent cher. Regarde où le cavalier adverse peut sauter au coup suivant.",
  ],
  matsRates: [
    "Tu avais un mat sur l'échiquier et tu ne l'as pas vu. Cherche toujours d'abord les échecs.",
    "Le mat était là, en 3 coups ou moins. Prends 5 secondes pour regarder chaque échec possible.",
    "Tu laisses filer des mats. Une habitude : avant chaque coup, regarde les échecs que tu peux donner.",
  ],
  dameTot: [
    "Ta dame sort très tôt, puis elle se fait chasser. Tu perds du temps pendant que l'adversaire se développe.",
    "Sortir la dame dès le début, c'est lui faire faire trois allers-retours. Sors d'abord cavaliers et fous.",
    "Ta dame part seule en mission et revient bredouille. Les petites pièces d'abord.",
  ],
  roiCentre: [
    "Ton roi reste au centre trop longtemps, et tes erreurs arrivent juste après. Roque plus tôt.",
    "Sans roque, ton roi prend les coups. Mets-le à l'abri avant le coup 10.",
    "Le roi au centre attire les attaques. Le roque, c'est ta ceinture de sécurité.",
  ],
  ouverture: [
    "Tu perds déjà l'avantage dans les 12 premiers coups. Une seule ouverture bien apprise changerait tout.",
    "Tes débuts de partie te coûtent cher. Apprends les idées de ton ouverture, pas seulement les coups.",
    "Les ouvertures te font perdre des points dès le départ. On va réviser celle qui te coûte le plus.",
  ],
  envolees: [
    "Tu étais nettement mieux, puis la partie t'a échappé. Quand tu gagnes, simplifie et protège tout.",
    "Tu as eu des parties gagnantes qui ont fini en nulle ou en défaite. Avec de l'avance, joue sûr.",
    "Des victoires t'ont glissé entre les doigts. Quand tu mènes, cherche d'abord les menaces adverses.",
  ],
  chrono: [
    "Quand il te reste peu de temps, tes erreurs se multiplient. Joue plus vite au début pour garder du temps.",
    "Tes pires coups arrivent quand l'horloge presse. Garde au moins un tiers de ton temps pour la fin.",
    "La pendule te fait paniquer. Entraîne-toi en partie plus lente, puis accélère.",
  ],
}
const RESUME = {
  enPrise: (n, p) => `Tu joues bien certains coups, mais tu laisses traîner tes pièces comme des chaussettes : ${n} pièces offertes en ${p} parties.`,
  cadeaux: (n, p) => `Tu es trop poli : ${n} cadeaux de l'adversaire pas ramassés en ${p} parties.`,
  fourchettes: (n, p) => `Les cavaliers adverses t'adorent : ${n} fourchettes subies en ${p} parties.`,
  matsRates: (n, p) => `Le mat te fait coucou et tu regardes ailleurs : ${n} mats ratés en ${p} parties.`,
  dameTot: (n, p) => `Ta dame est pressée : sortie trop tôt dans ${n} parties sur ${p}.`,
  roiCentre: (n, p) => `Ton roi aime le centre-ville : ${n} parties sans roque qui ont mal tourné sur ${p}.`,
  ouverture: (n, p) => `Tes ouvertures te coûtent cher : ${n} débuts ratés en ${p} parties.`,
  envolees: (n, p) => `Tu gagnes… puis tu oublies de finir : ${n} parties gagnantes envolées sur ${p}.`,
  chrono: (n, p) => `La pendule est ta pire ennemie : ${n} erreurs dans le temps qui reste en ${p} parties.`,
}

// analyses : [{ partie, coups }] → le rapport complet (les droits Gratuit / Maître sont appliqués à l'écran)
export function rapport(analyses) {
  const n = analyses.length || 1
  const tous = analyses.flatMap((a) => a.coups)
  const precision = tous.length ? Math.round(tous.reduce((s, c) => s + c.precision, 0) / tous.length) : 0
  const compte = (k) => +(tous.filter((c) => c.classe === k).length / n).toFixed(1)
  const erreurs = DETECTEURS.map((d) => {
    const occ = analyses.flatMap((a) => d.occurrences(a.partie, a.coups))
    return { id: d.id, nom: d.nom, nombre: occ.length, score: +(occ.length * 10 / n).toFixed(1), exemples: occ.sort((a, b) => b.perte - a.perte), explication: EXPLICATIONS[d.id][occ.length % 3] }
  }).sort((a, b) => b.score - a.score)
  const top = erreurs.filter((e) => e.nombre > 0).slice(0, 3)
  // ouvertures : par nom et par couleur
  const ouv = new Map()
  for (const { partie, coups } of analyses) {
    const k = `${partie.ouverture ?? "Inconnue"}|${partie.couleur}`
    const o = ouv.get(k) ?? { nom: partie.ouverture ?? "Inconnue", couleur: partie.couleur, parties: 0, gagnees: 0, perte: 0, coups: 0 }
    o.parties++
    if (partie.resultat === "gagne") o.gagnees++
    o.perte += coups.reduce((s, c) => s + Math.min(c.perte, 500), 0)
    o.coups += coups.length
    ouv.set(k, o)
  }
  const ouvertures = [...ouv.values()].map((o) => ({ ...o, victoires: Math.round((o.gagnees / o.parties) * 100), perteMoyenne: o.coups ? Math.round(o.perte / o.coups) : 0 })).sort((a, b) => b.parties - a.parties)
  const elos = analyses.map((a) => a.partie.elo).filter((e) => Number.isFinite(e))
  return {
    parties: analyses.length,
    elo: elos.length ? Math.round(elos.reduce((s, e) => s + e, 0) / elos.length) : null,
    resume: top.length ? RESUME[top[0].id](top[0].nombre, analyses.length) : "Rien de grave à signaler. Tu es sûr que c'est bien toi qui as joué ?",
    precision,
    parPartie: { gaffes: compte("gaffe"), erreurs: compte("erreur"), imprecisions: compte("imprecision") },
    erreurs: top,
    tousDetecteurs: erreurs,
    ouvertures,
  }
}
