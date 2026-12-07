export type Piece = { id: string; color: "w" | "b"; type: string; square: string };

export type Ply = {
  san: string;
  label: string;
  desc: string;
  color: "w" | "b";
  piece: string;
  captured: string | null;
  moves: { id: string; from: string; to: string }[];
  removed: string | null;
  removedSquare?: string | null;
  promotion: { id: string; type: string } | null;
  capture: boolean;
  check: boolean;
  mate: boolean;
  king: string | null;
  arrows: [string, string][];
  mark: "??" | "!" | null;
  start: number;
  hold: number;
  think?: number;
};

export type Voice = { src: string; start: number; dur: number; text: string; ply?: number; words?: { w: string; s: number; e: number }[] };

export type LessonVideoData = {
  // accroche de 6 s devant la leçon (voir Accroches.tsx)
  accroche?: import("./Accroches").AccrocheData;
  id: string;
  fps: number;
  durationInFrames: number;
  meta: {
    nom: string;
    accroche: string;
    categorie: string;
    couleur: "blancs" | "noirs";
    ouverture: string;
    fin: string;
    conclusion: string;
    defense: string;
  };
  scenes: { boardStart: number; outroStart: number };
  tempo?: number;
  short?: boolean;
  // pas à pas : chaque coup expliqué lentement (flèche, glissé, nom du coup en gros, une phrase)
  pas?: boolean;
  // Vidéos vivantes (accroche, réactions du Fou, fin variée)
  vivant?: {
    accroche?: { style: "slam" | "question" | "stop" | "compte"; texte: string; fin?: number };
    // début lent : la position reste immobile, le titre et l'enjeu en gros, puis le 1er coup à introFin
    titre?: string;
    enjeu?: string[];
    introFin?: number;
    // pas à pas : « Et là… regarde bien. » (début de la phase piège)
    piege?: number;
    voixIntro?: { start: number; dur: number };
    // gros textes sur les moments forts (« PIÈGE ! »)
    gros?: { at: number; fin: number; texte: string }[];
    // le Fou débarque : expression, côté d'entrée
    reactions?: { at: number; accroche?: boolean; texte: string; tete?: string; cote?: "g" | "d"; voix?: { src: string; start: number; dur: number }; duree?: number }[];
    fin: string;
    etapes?: string[];
    question?: string;
    defi?: string;
  };
  pieces: Piece[];
  plies: Ply[];
  voices: Voice[];
};

// Couleurs de la marque (mêmes que le site)
export const C = {
  bg: "#0f1f19",
  bg2: "#1b3328",
  text: "#f3efe6",
  muted: "#b9c7bd",
  me: "#7fd06a", // couleur de « toi » (vert)
  them: "#e9e4da", // couleur de l'adversaire (crème)
  accent: "#7fd06a",
  danger: "#ef4444",
  good: "#22c55e",
  light: "#eeeed2",
  dark: "#769656",
};
