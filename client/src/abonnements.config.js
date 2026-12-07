// =====================================================================
// Fou du Roi — LES ABONNEMENTS (seul endroit où sont les prix et les droits).
// Changer un prix ou un avantage = changer une ligne ici. Rien d'autre.
// Source : PLAN-abonnements.md (sections 1, 1 bis et 3).
// =====================================================================

export const ESSAI_JOURS = 7 // essai gratuit, seulement sur le Club

// Les offres, de la moins chère à la plus chère (l'ordre sert à trouver
// « l'offre la moins chère qui débloque » sur les murs payants).
export const OFFRES = {
  gratuit: { id: "gratuit", nom: "Gratuit", mois: 0, an: 0 },
  eleve: {
    id: "eleve", nom: "Élève", mois: 3.99, an: 39,
    avantages: ["Toutes les vidéos, sans limite", "Toutes les leçons", "Tous les pièges en jokers", "Jamais de pub"],
  },
  club: {
    id: "club", nom: "Club", mois: 4.99, an: 49, essai: true, vedette: true,
    avantages: ["Tout ce qu'il y a dans Élève", "Toutes les ceintures, avec examens et diplômes", "Les 5 niveaux du Fou", "Le défi de la semaine et le classement"],
  },
  maitre: {
    id: "maitre", nom: "Maître", mois: 9.99, an: 99,
    avantages: ["Tout ce qu'il y a dans Club", "L'analyse de 50 de tes parties", "Le Fou t'explique tes coups (30 par jour)", "Ta partie en vidéo (4 par mois)", "Seconde chance sur tes gaffes"],
  },
}
export const ORDRE = ["gratuit", "eleve", "club", "maitre"]

// Offre Famille : 4 profils enfants avec tout le Club, à l'année seulement.
export const FAMILLE = { id: "famille", nom: "Famille", an: 99, enfants: 4, comme: "club", bientot: true }

const TOUT = Infinity

// Les droits de chaque offre (section 1 du plan). Un nombre = une limite, true/false = oui/non.
export const DROITS = {
  //                    gratuit                eleve      club       maitre
  videosParJour:     { gratuit: "freePerDay", eleve: TOUT, club: TOUT, maitre: TOUT },
  toutesLesLecons:   { gratuit: false,        eleve: true, club: true, maitre: true }, // gratuit : la leçon du jour
  cartesCarnet:      { gratuit: 3,            eleve: TOUT, club: TOUT, maitre: TOUT },
  salleAmi:          { gratuit: true,         eleve: true, club: true, maitre: true },
  niveauFouMax:      { gratuit: 3,            eleve: 3,    club: 5,    maitre: 5 },
  ceinturesMax:      { gratuit: 2,            eleve: 2,    club: 7,    maitre: 7 }, // 2 = blanche + jaune
  examensCeinture:   { gratuit: false,        eleve: false, club: true, maitre: true },
  defiSemaine:       { gratuit: false,        eleve: false, club: true, maitre: true }, // les autres : voir seulement
  partiesAnalysees:  { gratuit: 10,           eleve: 10,   club: 10,   maitre: 50 },
  rapportComplet:    { gratuit: false,        eleve: false, club: false, maitre: true }, // sinon : erreur n°1 seulement
  explicationsIAParJour: { gratuit: 0,        eleve: 0,    club: 0,    maitre: 30 },
  prepareAdversaire: { gratuit: false,        eleve: false, club: false, maitre: true },
  partieEnVideoParMois: { gratuit: 0,         eleve: 0,    club: 0,    maitre: 4 },
  secondeChance:     { gratuit: false,        eleve: false, club: false, maitre: true },
  jokersParJour:     { gratuit: 3,            eleve: 5,    club: 10,   maitre: TOUT },
  espaceParents:     { gratuit: false,        eleve: false, club: false, maitre: false, famille: true },
}
// Famille = tout le Club (FAMILLE.comme), sauf ce qui est écrit dans la colonne famille ci-dessus.
export const droitDe = (cle, offre) => (offre === "famille" ? DROITS[cle].famille ?? DROITS[cle][FAMILLE.comme] : DROITS[cle][offre])

// ---------------------------------------------------------------------
// TABLEAU DE COMPARAISON (page Tarifs + « Mon abonnement » dans Moi).
// Une ligne par avantage. valeur(offre) rend : true (✓), false (✗) ou un petit texte (la limite).
// Il lit DROITS : changer un droit plus haut change le tableau tout seul.
// ---------------------------------------------------------------------
export const COLONNES = ["gratuit", "eleve", "club", "maitre", "famille"]
const oui = (n, texte) => (n === TOUT ? true : n ? texte(n) : false)
export const COMPARAISON = [
  { id: "videos", label: "Vidéos", valeur: (o) => (droitDe("videosParJour", o) === "freePerDay" ? `${VIDEOS_GRATUITES.parJour} par jour` : "Illimitées") },
  { id: "lecons", label: "Leçons", valeur: (o) => (droitDe("toutesLesLecons", o) ? "Toutes" : "1 par jour") },
  { id: "carnet", label: "Pièges appris (jokers)", valeur: (o) => oui(droitDe("cartesCarnet", o), (n) => `${n} cartes`) },
  { id: "jokers", label: "Jokers par jour", aide: "jokers", valeur: (o) => (droitDe("jokersParJour", o) === TOUT ? "Illimités" : `${droitDe("jokersParJour", o)} par jour`) },
  { id: "bots", label: "Jouer contre le Fou", valeur: (o) => `Niveaux 1 à ${droitDe("niveauFouMax", o)}` },
  { id: "ceintures", aide: "ceintures", label: "Ceintures", valeur: (o) => (droitDe("examensCeinture", o) ? "Toutes, avec examens" : `Les ${droitDe("ceinturesMax", o)} premières`) },
  { id: "analyse", aide: "analyse", label: "Analyse de tes parties", valeur: (o) => `${droitDe("partiesAnalysees", o)} parties${droitDe("rapportComplet", o) ? ", rapport complet" : ""}` },
  { id: "ia", aide: "ia", label: "Le Fou t'explique tes coups", valeur: (o) => oui(droitDe("explicationsIAParJour", o), (n) => `${n} par jour`) },
  { id: "secondeChance", aide: "secondeChance", label: "Seconde chance", valeur: (o) => droitDe("secondeChance", o) },
  { id: "partieVideo", aide: "partieVideo", label: "Ta partie en vidéo", valeur: (o) => oui(droitDe("partieEnVideoParMois", o), (n) => `${n} par mois`) },
  { id: "parents", aide: "parents", label: "Espace parents", valeur: (o) => droitDe("espaceParents", o) },
]

// Vidéos gratuites : 5 le tout premier jour (pour découvrir), puis 2 par jour.
export const VIDEOS_GRATUITES = { premierJour: 5, parJour: 2 }

// Petits textes des murs payants : ce qu'on rate, pour chaque fonctionnalité.
export const MURS = {
  videosParJour: { titre: "Tu veux la suite ?", texte: "Tes vidéos gratuites du jour sont finies. Elles reviennent demain." },
  toutesLesLecons: { titre: "Cette leçon est pour les élèves", texte: "En gratuit, tu as la leçon du jour. Élève débloque toutes les leçons." },
  cartesCarnet: { titre: "Ton carnet est plein", texte: "En gratuit, le carnet garde 3 cartes. Élève débloque les 42." },
  niveauFouMax: { titre: "Le Fou rusé t'attend", texte: "Les niveaux 4 et 5 du Fou sont dans le Club." },
  ceinturesMax: { titre: "La ceinture orange se passe en examen", texte: "Le programme est visible. L'examen et le diplôme sont dans le Club." },
  jokersParJour: { titre: "Plus de jokers aujourd'hui", texte: "Ils reviennent à minuit. Avec une formule au-dessus, tu en as plus chaque jour." },
  examensCeinture: { titre: "Passe ton examen", texte: "Les examens et les diplômes sont dans le Club." },
  rapportComplet: { titre: "Tes 3 erreurs, en entier", texte: "Tu vois combien de fois elles reviennent. Maître te montre lesquelles, avec tous les exemples et le programme complet." },
  partiesAnalysees: { titre: "Analyse 50 parties", texte: "En gratuit, le Fou lit tes 10 dernières parties. Maître en lit 50, pour un rapport bien plus sûr." },
}
