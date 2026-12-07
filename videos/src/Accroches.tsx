// 5 accroches de 6 s pour le mat de Légal (test A/B des 4 premières secondes).
// Règles : ça bouge dès l'image 0, effet sonore fort à 0 s, le Fou en GRAND dès l'image 0,
// 6 mots max par écran, à 4 s une question ou une promesse. Aucune fausse statistique.
import React from "react";
import { AbsoluteFill, Img, Sequence, getInputProps, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { loadFont } from "@remotion/google-fonts/Fraunces";
import { C } from "./types";
import LEGAL from "./accroches-legal.json";

const { fontFamily } = loadFont("normal", { weights: ["800"], subsets: ["latin", "latin-ext"] });
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const GOLD = "#e0b15a";
const RED = "#ef4444";
type Pos = Record<string, string>;
// Données d'une accroche placée devant une leçon (construites par tools/build-timeline.mjs --short)
export type AccrocheData = {
  type: "stop" | "fin";
  duree: number;
  positions: Pos[]; // 0 = départ, puis après chaque coup (la dernière = le mat)
  flip?: boolean; // tu joues les noirs
  mat: string; // case du roi maté
  coups: number; // « Mat en N coups »
  stop?: { idx: number; from: string; to: string; texte: string };
  voix: { src: string; dur: number };
  lien?: { src: string; dur: number }; // réplique du Fou pendant la transition
};
const P = (i: number) => LEGAL[i].pos as unknown as Pos;
// Contrôle « aucun texte hors écran » : rendu avec { texteSeul: true } → seul le texte est dessiné, sur fond noir
// (tools/verif-textes.mjs vérifie ensuite que rien ne touche les bords, image par image).
export const TEXTE_SEUL = !!(getInputProps() as { texteSeul?: boolean }).texteSeul;
const Flash: React.FC<{ o: number }> = ({ o }) => (TEXTE_SEUL ? null : <AbsoluteFill style={{ background: "#fff", opacity: o, zIndex: 9 }} />);

// ---------- briques ----------
const BOARD = 1000;
const BX = 40;
const BY = 700;
let FLIP = false; // fixé par chaque accroche avant le rendu du plateau
const xy = (sq: string) => { const x = sq.charCodeAt(0) - 97, y = 8 - Number(sq[1]); return FLIP ? { x: 7 - x, y: 7 - y } : { x, y }; };

const Plateau: React.FC<{ pos: Pos; hide?: string[]; marks?: Record<string, string>; style?: React.CSSProperties; children?: React.ReactNode }> = ({ pos, hide = [], marks = {}, style, children }) => {
  const c = BOARD / 8;
  if (TEXTE_SEUL) return null;
  return (
    <div style={{ position: "absolute", left: BX, top: BY, width: BOARD, height: BOARD, borderRadius: 18, overflow: "hidden", boxShadow: "0 30px 80px #0009", ...style }}>
      {Array.from({ length: 64 }, (_, i) => {
        const x = i % 8, y = Math.floor(i / 8);
        return <div key={i} style={{ position: "absolute", left: x * c, top: y * c, width: c, height: c, background: (x + y) % 2 ? C.dark : C.light }} />;
      })}
      {Object.entries(marks).map(([sq, col]) => {
        const p = xy(sq);
        return <div key={"m" + sq} style={{ position: "absolute", left: p.x * c, top: p.y * c, width: c, height: c, background: col }} />;
      })}
      {Object.entries(pos).filter(([sq]) => !hide.includes(sq)).map(([sq, pc]) => {
        const p = xy(sq);
        return <Img key={sq + pc} src={staticFile(`pieces/${pc}.svg`)} style={{ position: "absolute", left: p.x * c, top: p.y * c, width: c, height: c }} />;
      })}
      {children}
    </div>
  );
};

// pièce libre (pour les glissés), coordonnées en cases (peuvent être fractionnaires)
const Piece: React.FC<{ pc: string; x: number; y: number; scale?: number }> = ({ pc, x, y, scale = 1 }) => {
  const c = BOARD / 8;
  return <Img src={staticFile(`pieces/${pc}.svg`)} style={{ position: "absolute", left: x * c, top: y * c, width: c, height: c, scale: String(scale), zIndex: 5 }} />;
};

// gros texte qui claque (6 mots max)
// y = distance depuis le haut ; y négatif = distance depuis le BAS (le texte monte s'il passe sur 2 lignes)
const Slam: React.FC<{ at: number; to?: number; children: React.ReactNode; y: number; size?: number; color?: string; rot?: number; bg?: string }> = ({ at, to = 999, children, y, size = 120, color = "#fff", rot = 0, bg }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < at || f >= to) return null;
  const s = spring({ frame: f - at, fps, config: { damping: 11, stiffness: 220 } });
  return (
    <div style={{ position: "absolute", left: 60, right: 60, ...(y < 0 ? { bottom: -y } : { top: y }), textAlign: "center", zIndex: 20, scale: String(Math.min(1.08, interpolate(s, [0, 1], [0.55, 1]))), opacity: at === 0 ? 1 : interpolate(f - at, [0, 3], [0, 1], clamp), rotate: `${rot}deg` }}>
      <span style={{ fontFamily, fontWeight: 800, fontSize: size, lineHeight: 1.02, color, WebkitTextStroke: `${Math.round(size / 18)}px #0b140e`, paintOrder: "stroke", textShadow: "0 10px 0 #0b140e, 0 18px 40px #000c", background: bg, padding: bg ? "6px 28px" : 0, borderRadius: 24, display: "inline-block" }}>
        {children}
      </span>
    </div>
  );
};

const Fou: React.FC<{ h: string; x: number; y: number; size: number; rot?: number; z?: number; tete?: boolean }> = ({ h, x, y, size, rot = 0, z = 10, tete }) => (TEXTE_SEUL ? null :
  <Img src={staticFile(`fou/${tete ? "tete-" : ""}${h}.svg`)} style={{ position: "absolute", left: x, top: y, width: size, height: size, rotate: `${rot}deg`, zIndex: z, filter: "drop-shadow(0 24px 40px #000b)" }} />
);

const Son: React.FC<{ at: number; src: string; volume?: number }> = ({ at, src, volume = 1 }) => (
  <Sequence from={at} layout="none"><Audio src={staticFile(src)} volume={volume} /></Sequence>
);

// fond qui bouge toujours (rayons dorés qui tournent)
const Fond: React.FC<{ tint?: string }> = ({ tint = "#10301a" }) => {
  const f = useCurrentFrame();
  if (TEXTE_SEUL) return <AbsoluteFill style={{ background: "#000" }} />;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(80% 60% at 50% 45%, ${tint} 0%, #050c07 85%)` }}>
      <AbsoluteFill style={{ background: `repeating-conic-gradient(from ${f * 0.9}deg at 50% 40%, ${GOLD}26 0deg 9deg, transparent 9deg 24deg)` }} />
    </AbsoluteFill>
  );
};

const secoue = (f: number, a: number, b: number, amp: number) => {
  const k = interpolate(f, [a, b], [1, 0], clamp);
  return { translate: `${Math.sin(f * 2.7) * amp * k}px ${Math.cos(f * 3.3) * amp * k}px` };
};

// ---------- 1. LA FIN D'ABORD ----------
const FinDabord: React.FC<{ a?: AccrocheData }> = ({ a = LEGAL_FIN }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  FLIP = !!a.flip;
  const last = a.positions.length - 1;
  // rembobinage : du mat au début, entre les images 62 et 104
  const idx = f < 62 ? last : Math.max(0, Math.round(last * (1 - (f - 62) / 42)));
  const rew = f >= 58 && f < 110;
  const zoom = interpolate(f, [0, 50], [1.18, 1], clamp);
  const stamp = spring({ frame: f, fps, config: { damping: 9, stiffness: 260 } });
  const rire = Math.sin(f * 0.9) * 6;
  return (
    <AbsoluteFill style={{ ...secoue(f, 0, 18, 26) }}>
      <Fond tint={rew ? "#1a1a2a" : "#3a2a08"} />
      <Plateau pos={a.positions[idx]} marks={idx === last ? { [a.mat]: `${RED}cc` } : {}} style={{ scale: String(zoom), filter: rew ? "saturate(0.3) contrast(1.2)" : "none" }} />
      {rew && (
        <AbsoluteFill style={{ zIndex: 15, background: TEXTE_SEUL ? "none" : "repeating-linear-gradient(0deg, #ffffff10 0 3px, transparent 3px 9px)", translate: `0 ${(f * 23) % 9}px` }}>
          <div style={{ position: "absolute", left: 60, top: 560, fontFamily, fontWeight: 800, fontSize: 110, color: "#fff", opacity: f % 10 < 6 ? 1 : 0.3 }}>◀◀</div>
        </AbsoluteFill>
      )}
      {f < 58 && (
        <div style={{ position: "absolute", left: 60, right: 60, top: 1050, textAlign: "center", zIndex: 20, scale: String(Math.min(1.08, interpolate(stamp, [0, 1], [0.5, 1]))), rotate: "-9deg" }}>
          <span style={{ fontFamily, fontWeight: 800, fontSize: 130, color: RED, border: `14px solid ${RED}`, borderRadius: 26, padding: "4px 30px", background: "#fff2", textShadow: "0 6px 0 #0008" }}>ÉCHEC ET MAT</span>
        </div>
      )}
      <Fou h="mdr" x={-60 + rire} y={-40 + Math.abs(rire) * 2} size={interpolate(f, [100, 120], [820, 520], clamp)} rot={rire} z={12} />
      <Slam at={40} to={112} y={380} size={110} color={GOLD}>Mat en {a.coups} coups.</Slam>
      <Slam at={112} y={540} size={120}>On rembobine{"\u00a0"}?</Slam>
      <Son at={0} src="sfx/impact.wav" />
      <Son at={0} src="sfx/grelots.wav" volume={0.7} />
      <Son at={3} src={a.voix.src} />
      <Son at={60} src="sfx/rewind.wav" volume={0.8} />
      <Son at={112} src="sfx/ding.wav" volume={0.6} />
    </AbsoluteFill>
  );
};

// ---------- 2. STOP ! ----------
const Stop: React.FC<{ a?: AccrocheData }> = ({ a = LEGAL_STOP }) => {
  const f = useCurrentFrame();
  FLIP = !!a.flip;
  const st = a.stop!;
  const A = xy(st.from), B = xy(st.to), c = BOARD / 8;
  const { fps } = useVideoConfig();
  const surgit = spring({ frame: f, fps, config: { damping: 10, stiffness: 200 } });
  const blink = Math.sin(f * 0.7) > 0 ? `${RED}ee` : `${RED}44`;
  const petit = interpolate(f, [104, 118], [0, 1], clamp);
  const size = interpolate(surgit, [0, 1], [620, 900]) * (1 - petit * 0.55);
  return (
    <AbsoluteFill style={{ ...secoue(f, 0, 30, 34) }}>
      <Fond tint="#3a0d0d" />
      <Plateau pos={a.positions[st.idx]} marks={{ [st.to]: blink, [st.from]: `${GOLD}aa` }} style={{ scale: String(interpolate(f, [0, 180], [1.05, 1.12])) }}>
        <svg width={BOARD} height={BOARD} style={{ position: "absolute", left: 0, top: 0, zIndex: 6 }}>
          <line x1={(A.x + 0.5) * c} y1={(A.y + 0.5) * c} x2={(B.x + 0.5) * c - Math.sign(B.x - A.x) * 50} y2={(B.y + 0.5) * c - Math.sign(B.y - A.y) * 50} stroke={RED} strokeWidth={26} strokeLinecap="round" opacity={0.9} />
        </svg>
      </Plateau>
      <Fou h="choque" x={540 - size / 2 + petit * 300} y={interpolate(petit, [0, 1], [60, -20])} size={size} z={12} rot={Math.sin(f * 1.3) * 4 * (1 - petit)} />
      <Slam at={0} to={110} y={1080} size={230} color={RED} rot={-6}>STOP{"\u00a0"}!</Slam>
      <Slam at={30} to={110} y={1420} size={100}>{st.texte}</Slam>
      <Slam at={110} y={300} size={110} color={GOLD}>Pourquoi{"\u00a0"}? Regarde bien…</Slam>
      <Son at={0} src="sfx/impact.wav" />
      <Son at={0} src="sfx/boing.wav" volume={0.6} />
      <Son at={4} src={a.voix.src} />
      <Son at={110} src="sfx/whoosh.wav" volume={0.6} />
    </AbsoluteFill>
  );
};

// ---------- 3. LA DAME QUI EXPLOSE ----------
const Explose: React.FC = () => {
  const f = useCurrentFrame();
  FLIP = false;
  const t = interpolate(f, [0, 10], [0, 1], clamp);
  // fou noir g4 → d1 (x 6→3, y 4→7)
  const bx = 6 - 3 * t, by = 4 + 3 * t;
  const boom = f - 10;
  const flash = interpolate(boom, [0, 2, 8], [0, 1, 0], clamp);
  const eclats = Array.from({ length: 34 }, (_, i) => {
    const a = (i / 34) * Math.PI * 2 + i, v = 18 + (i % 7) * 6;
    const x = 3.5 * 125 + Math.cos(a) * v * boom, y = 7.5 * 125 + Math.sin(a) * v * boom + 0.9 * boom * boom;
    return boom > 0 && boom < 60 ? <div key={i} style={{ position: "absolute", left: x, top: y, width: 18 + (i % 4) * 10, height: 12 + (i % 3) * 8, background: i % 3 ? GOLD : "#fff3c4", rotate: `${boom * (i % 5) * 9}deg`, zIndex: 7, borderRadius: 4, opacity: interpolate(boom, [40, 60], [1, 0], clamp) }} /> : null;
  });
  const perdu = f >= 94;
  return (
    <AbsoluteFill style={{ ...secoue(f, 10, 34, 38) }}>
      <Fond tint={perdu ? "#3a0d0d" : "#3a2a08"} />
      <Plateau pos={P(9)} hide={["g4", ...(boom >= 0 ? ["d1"] : [])]} marks={boom >= 0 ? { d1: `${GOLD}cc` } : { g4: `${GOLD}88`, d1: `${RED}88` }} style={{ scale: String(1 + flash * 0.06) }}>
        <Piece pc="bB" x={bx} y={by} scale={1 + interpolate(f, [0, 5, 10], [0, 0.35, 0], clamp)} />
        {boom < 0 && null}
        {eclats}
      </Plateau>
      <Flash o={flash * 0.8} />
      <Fou h={perdu ? "mdr" : "choque"} x={interpolate(f, [0, 8], [560, 380], clamp)} y={-30} size={perdu ? 760 : 820} z={12} rot={perdu ? Math.sin(f) * 6 : -6} />
      <Slam at={8} to={94} y={-80} size={100}>Il a pris la dame…</Slam>
      <Slam at={94} to={114} y={-80} size={110} color={RED} rot={-4}>…et il a PERDU.</Slam>
      <Slam at={114} y={-80} size={100} color={GOLD}>Mat en 2 coups. Regarde{"\u00a0"}!</Slam>
      <Son at={0} src="sfx/whoosh.wav" />
      <Son at={10} src="sfx/impact.wav" />
      <Son at={10} src="sfx/capture.wav" />
      <Son at={14} src="voices-fou/accroches/perdu.mp3" />
      <Son at={94} src="sfx/boing.wav" volume={0.5} />
    </AbsoluteFill>
  );
};

// ---------- 4. CHRONO ----------
const Chrono: React.FC = () => {
  const f = useCurrentFrame();
  FLIP = false;
  const { fps } = useVideoConfig();
  const n = f < 24 ? null : f < 52 ? 3 : f < 80 ? 2 : f < 108 ? 1 : 0;
  const local = (f - 24) % 28;
  const pop = spring({ frame: local, fps, config: { damping: 9, stiffness: 240 } });
  const ongles = Math.sin(f * 2.4) * 10;
  const fini = f >= 108;
  return (
    <AbsoluteFill style={{ ...secoue(f, 0, 14, 24), ...(fini ? secoue(f, 108, 124, 30) : {}) }}>
      <Fond tint={fini ? "#3a0d0d" : "#10301a"} />
      <Plateau pos={P(10)} marks={fini ? { f7: `${GOLD}cc`, d5: `${GOLD}cc` } : {}} style={{ scale: String(1 + 0.025 * Math.sin(f * 0.4)) }} />
      <Fou h="concentre" x={-80 + ongles} y={60 + Math.abs(ongles)} size={660} z={12} rot={ongles * 0.6} />
      <Slam at={0} to={108} y={-80} size={92}>Trouve le mat en 3{"\u00a0"}secondes{"\u00a0"}!</Slam>
      {n !== null && n > 0 && (
        <div style={{ position: "absolute", right: 40, top: 90, width: 440, height: 440, zIndex: 20, display: "grid", placeItems: "center", scale: String(Math.min(1.06, interpolate(pop, [0, 1], [0.5, 1]))) }}>
          <svg width={440} height={440} style={{ position: "absolute" }}>
            <circle cx={220} cy={220} r={200} fill="#0b140e" stroke="#ffffff33" strokeWidth={22} />
            <circle cx={220} cy={220} r={200} fill="none" stroke={n === 1 ? RED : GOLD} strokeWidth={22} strokeDasharray={1257} strokeDashoffset={1257 * (local / 28)} transform="rotate(-90 220 220)" />
          </svg>
          <span style={{ position: "relative", fontFamily, fontWeight: 800, fontSize: 300, color: n === 1 ? RED : "#fff", lineHeight: 1 }}>{n}</span>
        </div>
      )}
      <Slam at={108} to={999} y={470} size={130} color={RED} rot={-5}>TEMPS ÉCOULÉ{"\u00a0"}!</Slam>
      <Slam at={116} y={-80} size={100} color={GOLD}>Tu l'as vu{"\u00a0"}? Regarde.</Slam>
      <Son at={0} src="sfx/impact.wav" />
      <Son at={0} src="sfx/grelots.wav" volume={0.6} />
      <Son at={3} src="voices-fou/accroches/chrono.mp3" />
      <Son at={24} src="sfx/tick.wav" />
      <Son at={52} src="sfx/tick.wav" />
      <Son at={80} src="sfx/tick.wav" />
      <Son at={108} src="sfx/buzzer.wav" volume={0.8} />
    </AbsoluteFill>
  );
};

// ---------- 5. LE FOU PROVOQUE ----------
const Provoque: React.FC = () => {
  const f = useCurrentFrame();
  FLIP = false;
  const { fps } = useVideoConfig();
  const SNAP = 112;
  const apres = f >= SNAP;
  const arrive = spring({ frame: f - SNAP, fps, config: { damping: 12, stiffness: 160 } });
  const tete = interpolate(f, [0, SNAP], [1250, 1450]);
  const flash = interpolate(f - SNAP, [0, 2, 8], [0, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ ...secoue(f, SNAP, SNAP + 16, 26) }}>
      <Fond tint="#2a3a08" />
      {apres && <Plateau pos={P(9)} marks={{ d1: `${RED}99`, g4: `${GOLD}99` }} style={{ rotate: `${interpolate(arrive, [0, 1], [-25, 0])}deg`, scale: String(interpolate(arrive, [0, 1], [0.2, 1])) }} />}
      {!apres ? (
        <Fou tete h="moqueur" x={540 - tete / 2 + Math.sin(f * 0.25) * 12} y={420 - tete * 0.2} size={tete} rot={Math.sin(f * 0.3) * 3} />
      ) : (
        <Fou h="moqueur" x={interpolate(arrive, [0, 1], [190, 600])} y={interpolate(arrive, [0, 1], [300, -10])} size={interpolate(arrive, [0, 1], [900, 480])} z={12} />
      )}
      <Flash o={flash * 0.85} />
      <Slam at={0} to={SNAP} y={1380} size={112}>Tu tombes dans ce piège, toi{"\u00a0"}?</Slam>
      <Slam at={84} to={SNAP} y={1680} size={120} color={GOLD} rot={-4}>Parie que oui.</Slam>
      <Slam at={114} y={250} size={110}>Alors, tu prends la dame{"\u00a0"}?</Slam>
      <Son at={0} src="sfx/grelots.wav" />
      <Son at={0} src="sfx/impact.wav" volume={0.8} />
      <Son at={3} src="voices-fou/accroches/provoque.mp3" />
      <Son at={SNAP - 2} src="sfx/snap.wav" />
      <Son at={SNAP} src="sfx/whoosh.wav" volume={0.7} />
    </AbsoluteFill>
  );
};

const LEGAL_POS = LEGAL.map((x) => x.pos as unknown as Pos);
const LEGAL_FIN: AccrocheData = { type: "fin", duree: 180, positions: LEGAL_POS, mat: "e7", coups: 7, voix: { src: "voices-fou/_common/on-rembobine.mp3", dur: 4.2 } };
const LEGAL_STOP: AccrocheData = { type: "stop", duree: 180, positions: LEGAL_POS, mat: "e7", coups: 7, voix: { src: "voices-fou/mat-de-legal/stop.mp3", dur: 2.8 },
  stop: { idx: 9, from: "g4", to: "d1", texte: "Ne prends PAS cette dame\u00a0!" } };

// Accroche placée devant une leçon (modèle) : STOP ! ou La fin d'abord
export const AccrocheLecon: React.FC<{ a: AccrocheData }> = ({ a }) => (a.type === "stop" ? <Stop a={a} /> : <FinDabord a={a} />);

export const ACCROCHES = { "accroche-1-fin-dabord": FinDabord, "accroche-2-stop": Stop, "accroche-3-dame-explose": Explose, "accroche-4-chrono": Chrono, "accroche-5-fou-provoque": Provoque } as const;

// ---------- Transition accroche → leçon (≈ 1,2 s) ----------
// Les pièces reviennent en glissant à la position de départ (rembobinage + disque de DJ à l'envers), le fond passe en fondu
// vers celui de la leçon, le plateau prend la place et la taille de celui de la leçon,
// et le Fou fait le lien (« On rembobine ! ») avant de remonter dans la bande du haut.
export const TRANSITION = 36;
export const FOU_LIEN = 30; // le Fou reste encore ≈ 1 s sur la leçon avant de sortir par le haut (le titre arrive juste après)
type Rect = { left: number; top: number; size: number };

// associe chaque pièce de la position de départ à une pièce de même type de la position actuelle (la plus proche)
function glissements(de: Pos, vers: Pos) {
  const libres = Object.entries(de).map(([sq, pc]) => ({ sq, pc, pris: false }));
  const d = (a: string, b: string) => Math.hypot(a.charCodeAt(0) - b.charCodeAt(0), Number(a[1]) - Number(b[1]));
  const out: { pc: string; from: string | null; to: string }[] = [];
  for (const [to, pc] of Object.entries(vers)) {
    const c = libres.filter((x) => !x.pris && x.pc === pc).sort((a, b) => d(a.sq, to) - d(b.sq, to))[0];
    if (c) c.pris = true;
    out.push({ pc, from: c ? c.sq : null, to });
  }
  const restes = libres.filter((x) => !x.pris).map((x) => ({ pc: x.pc, from: x.sq }));
  return { out, restes };
}

export const TransitionAccroche: React.FC<{ a: AccrocheData; fond: React.ReactNode; cible: Rect }> = ({ a, fond, cible }) => {
  const f = useCurrentFrame();
  FLIP = !!a.flip;
  const t = interpolate(f, [2, TRANSITION - 4], [0, 1], { ...clamp, easing: (x) => x * x * (3 - 2 * x) });
  const de = a.type === "stop" ? a.positions[a.stop!.idx] : a.positions[0];
  // plateau de l'accroche à la fin (STOP : légèrement zoomé), puis celui de la leçon
  const z0 = a.type === "stop" ? 1.12 : 1;
  const r0 = { left: BX - (BOARD * (z0 - 1)) / 2, top: BY - (BOARD * (z0 - 1)) / 2, size: BOARD * z0 };
  const L = (k: keyof Rect) => interpolate(t, [0, 1], [r0[k], cible[k]]);
  const box = { left: L("left"), top: L("top"), size: L("size") };
  const c = box.size / 8;
  const { out, restes } = glissements(de, a.positions[0]);
  const at = (sq: string) => xy(sq);
  // chaque pièce part un peu après la précédente : effet « rembobinage »
  const tp = (i: number) => interpolate(f, [2 + (i % 6), TRANSITION - 6], [0, 1], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 3) });
  return (
    <AbsoluteFill>
      {!TEXTE_SEUL && <AbsoluteFill style={{ opacity: t }}>{fond}</AbsoluteFill>}
      <AbsoluteFill style={{ opacity: 1 - t }}><Fond tint={a.type === "stop" ? "#3a0d0d" : "#3a2a08"} /></AbsoluteFill>
      {/* la question de 4 s s'efface au lieu de disparaître d'un coup */}
      <AbsoluteFill style={{ opacity: interpolate(f, [0, 10], [1, 0], clamp), zIndex: 20 }}>
        {a.type === "stop"
          ? <Slam at={-60} y={300} size={110} color={GOLD}>Pourquoi{"\u00a0"}? Regarde bien…</Slam>
          : <Slam at={-60} y={540} size={120}>On rembobine{"\u00a0"}?</Slam>}
      </AbsoluteFill>
      {!TEXTE_SEUL && (
        <div style={{ position: "absolute", left: box.left, top: box.top, width: box.size, height: box.size, borderRadius: interpolate(t, [0, 1], [18, 8]), overflow: "hidden", boxShadow: "0 30px 80px #0009" }}>
          {Array.from({ length: 64 }, (_, i) => {
            const x = i % 8, y = Math.floor(i / 8);
            return <div key={i} style={{ position: "absolute", left: x * c, top: y * c, width: c, height: c, background: (x + y) % 2 ? C.dark : C.light }} />;
          })}
          {out.map((p, i) => {
            const B = at(p.to), A = p.from ? at(p.from) : B, k = tp(i);
            return <Img key={p.to} src={staticFile(`pieces/${p.pc}.svg`)} style={{ position: "absolute", left: (A.x + (B.x - A.x) * k) * c, top: (A.y + (B.y - A.y) * k) * c, width: c, height: c, opacity: p.from ? 1 : k }} />;
          })}
          {restes.map((p) => {
            const A = at(p.from);
            return <Img key={"r" + p.from} src={staticFile(`pieces/${p.pc}.svg`)} style={{ position: "absolute", left: A.x * c, top: A.y * c, width: c, height: c, opacity: 1 - t }} />;
          })}
          {/* lignes de rembobinage */}
          <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, #ffffff14 0 3px, transparent 3px 9px)", opacity: Math.sin(Math.PI * t), translate: `0 ${(f * 23) % 9}px` }} />
        </div>
      )}
      <div style={{ position: "absolute", left: 60, top: interpolate(t, [0, 1], [560, 250]), fontFamily, fontWeight: 800, fontSize: 90, color: "#fff", opacity: Math.sin(Math.PI * t) * (f % 8 < 5 ? 1 : 0.4), zIndex: 20 }}>◀◀</div>
      {/* vinyle tourné à l'envers (effet sonore ElevenLabs), calé sur les pièces qui glissent ; assez bas pour laisser passer la voix */}
      <Son at={2} src="sfx/vinyle.wav" volume={0.3} />
    </AbsoluteFill>
  );
};

// Le Fou qui fait le lien : il part de sa place dans l'accroche, va dans la bande du haut avec sa bulle, puis sort par le haut.
export const FouLien: React.FC<{ a: AccrocheData }> = ({ a }) => {
  const f = useCurrentFrame();
  const fin = a.type === "stop" ? { x: 640, y: -20, s: 405 } : { x: -60, y: -40, s: 520 };
  const band = { x: 10, y: -40, s: 300 };
  const k = interpolate(f, [0, 20], [0, 1], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 3) });
  const sort = interpolate(f, [TRANSITION + FOU_LIEN - 18, TRANSITION + FOU_LIEN], [0, 1], { ...clamp, easing: (x) => x * x });
  const x = interpolate(k, [0, 1], [fin.x, band.x]), s = interpolate(k, [0, 1], [fin.s, band.s]);
  const y = interpolate(k, [0, 1], [fin.y, band.y]) - sort * 420;
  const bulle = interpolate(f, [8, 14, TRANSITION + FOU_LIEN - 22, TRANSITION + FOU_LIEN - 14], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ zIndex: 50, pointerEvents: "none" }}>
      <Fou h="moqueur" x={x} y={y + Math.sin(f / 4) * 6} size={s} z={50} rot={Math.sin(f / 5) * 4} />
      {(
        <div style={{ position: "absolute", left: 300, right: 60, top: 60 - sort * 420, opacity: bulle, scale: String(Math.min(1.05, 0.6 + bulle * 0.45)), transformOrigin: "left center", zIndex: 51 }}>
          <span style={{ display: "inline-block", background: "#fff", color: "#0c1a10", fontFamily, fontWeight: 800, fontSize: 64, lineHeight: 1.05, padding: "18px 30px", borderRadius: 28, boxShadow: "0 10px 30px #0008" }}>On rembobine{"\u00a0"}!</span>
        </div>
      )}
    </AbsoluteFill>
  );
};
