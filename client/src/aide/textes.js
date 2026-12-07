// =====================================================================
// « COMMENT ÇA MARCHE » : tous les textes d'explication (seul endroit où ils sont écrits).
// TEXTES.md est généré à partir d'ici : node client/scripts/textes-aide.mjs
// bulle = ce que dit le Fou à la 1re ouverture de l'écran (1 phrase, une seule fois).
// phrase = la barre « Comment ça marche » en haut de l'écran (1 phrase). etapes = « Voir en 3 étapes ». icone = nom dans components/Icons.jsx.
// =====================================================================
export const AIDES = {
  videos: {
    titre: "Les vidéos",
    phrase: "Une vidéo = un piège en 1 minute. Ensuite, à toi de trouver le coup.",
    icone: "videos",
    bulle: "Ici, une vidéo = un piège en 1 minute. Swipe vers le haut pour la suivante.",
    etapes: [
      "Tu regardes : 1 minute, un piège, et le Fou qui commente.",
      "La vidéo s'arrête : à toi de trouver le coup sur l'échiquier.",
      "Trouvé ? Le piège devient un de tes jokers.",
    ],
  },
  lecons: {
    titre: "Les leçons",
    phrase: "Toutes les leçons, de la plus facile à la plus vicieuse.",
    icone: "grid",
    bulle: "Toutes les leçons sont rangées ici, de la plus facile à la plus vicieuse.",
    etapes: [
      "Choisis une leçon : chaque carte montre son niveau.",
      "Regarde la vidéo, en normal ou au ralenti ×0,5.",
      "Trouve le coup clé pour gagner la carte du piège.",
    ],
  },
  carnet: {
    titre: "Mes jokers",
    icone: "cards",
    phrase: "Chaque piège que tu apprends devient un joker. En partie, il te souffle le bon coup.",
    bulle: "Chaque piège que tu apprends devient un joker. En partie, il te souffle le bon coup.",
    etapes: [
      "Tu gagnes une carte en trouvant le coup clé après la leçon.",
      "Tu la révises d'autres jours pour gagner ses 3 étoiles de maîtrise.",
      "En partie, ta carte devient un joker quand son piège apparaît.",
    ],
  },
  jokers: {
    titre: "Les jokers",
    phrase: "Le bouton Joker brille ? Un de tes pièges peut t'aider : touche-le.",
    icone: "star",
    bulle: "Le bouton Joker brille ? Une de tes cartes peut servir. Touche-le !",
    etapes: [
      "1er toucher : je te souffle quelle carte ça te rappelle.",
      "2e toucher : la pièce à jouer s'allume. 3e : la flèche.",
      "Un joker = toute l'aide sur une position. Ils reviennent à minuit.",
    ],
  },
  salles: {
    titre: "Jouer avec un ami",
    phrase: "Crée une salle, envoie le code à ton ami, et jouez. Sans compte.",
    icone: "handshake",
    bulle: "Crée une salle, envoie le lien, et ton ami joue contre toi. Zéro compte.",
    etapes: [
      "Touche « Créer une partie » : la salle est prête.",
      "Envoie le lien par WhatsApp ou SMS.",
      "Ton ami ouvre le lien : la partie commence. Pas besoin de compte.",
    ],
  },
  fou: {
    titre: "Jouer contre le Fou",
    phrase: "Joue contre moi, le Fou, en 5 niveaux : de l'Endormi au Diabolique.",
    icone: "robot",
    bulle: "Moi, en 5 niveaux. Commence par l'Endormi, je suis gentil quand je dors.",
    etapes: [
      "Choisis un niveau : de l'Endormi au Diabolique.",
      "Joue : je commente tes coups (réglage dans Moi → Réglages → Le Fou).",
      "Bats-moi pour débloquer le niveau suivant.",
    ],
  },
  ceintures: {
    titre: "Les ceintures",
    icone: "ceintures",
    phrase: "Chaque ceinture = quelques leçons à regarder, puis 1 examen. Tu montes de la blanche à la noire.",
    bulle: "Comme au judo : chaque leçon et chaque carte te rapprochent de la ceinture suivante.",
    etapes: [
      "Regarde des leçons et maîtrise des cartes (3 étoiles).",
      "La barre se remplit : la ceinture suivante approche.",
      "Dans le Club, chaque ceinture se passe avec un examen et un diplôme.",
    ],
  },
  analyse: {
    titre: "L'analyse",
    phrase: "Ajoute une partie : je te montre ta plus grosse erreur et le bon coup.",
    icone: "analyse",
    bulle: "Colle une partie, et je te montre où ça a dérapé. Sans te juger. Enfin, un peu.",
    etapes: [
      "Ajoute une partie (contre moi, un ami, ou collée en PGN).",
      "Je repère ta plus grosse erreur et le coup qu'il fallait jouer.",
      "Rejoue la position pour que ça rentre.",
    ],
  },
}

// Les petits « ? » de la page abonnements : un avantage pas évident, expliqué en 1-2 phrases.
export const AVANTAGES = {
  jokers: "Un joker, c'est mon aide sur une position : la carte qu'elle te rappelle, puis la pièce, puis la flèche. Ils reviennent chaque nuit à minuit.",
  ia: "Après ta partie, tu touches un coup et je t'explique en une phrase pourquoi il était bon… ou pas.",
  secondeChance: "Tu viens de gaffer ? Je te ramène juste avant la gaffe pour trouver le bon coup toi-même.",
  partieVideo: "Ta meilleure partie devient une vidéo commentée par moi, prête à partager.",
  analyse: "Je passe tes parties au crible et je te montre ta plus grosse erreur. Le rapport complet montre tout.",
  ceintures: "Comme au judo, de la blanche à la noire. Dans le Club, chaque ceinture se gagne avec un examen.",
  parents: "Un tableau de bord pour les parents : progrès, temps passé, pièges appris, pour chaque enfant.",
}

// Quel écran pour quel chemin
export function sujetDe(path) {
  if (path === "/" || path.startsWith("/ecole")) return "videos"
  if (path === "/lecons") return "lecons"
  if (path.startsWith("/carnet")) return "carnet"
  if (path === "/robot/partie") return "jokers"
  if (path.startsWith("/robot")) return "fou"
  if (/^\/(jouer|creer|rejoindre|partie)/.test(path)) return "salles"
  if (path === "/ceintures") return "ceintures"
  if (path === "/analyse") return "analyse"
  return null
}
