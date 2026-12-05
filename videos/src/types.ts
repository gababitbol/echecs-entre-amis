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
  bg: "#0f1116",
  bg2: "#1a1e27",
  text: "#f3f4f6",
  muted: "#9aa3b2",
  me: "#f0b44c", // couleur de « toi »
  them: "#60a5fa", // couleur de l'adversaire
  accent: "#f0b44c",
  danger: "#ef4444",
  good: "#22c55e",
  light: "#e7dcc7",
  dark: "#7c8ca3",
};
