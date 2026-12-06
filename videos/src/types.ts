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
  pieces: Piece[];
  plies: Ply[];
  voices: Voice[];
};

// Couleurs de la marque (mêmes que le site)
export const C = {
  bg: "#000000",
  bg2: "#111111",
  text: "#ffffff",
  muted: "#a3a3a3",
  me: "#f5c542", // couleur de « toi » (or)
  them: "#d4d4d4", // couleur de l'adversaire (argent)
  accent: "#f5c542",
  danger: "#ef4444",
  good: "#22c55e",
  light: "#e9e4da",
  dark: "#8a7b62",
};
