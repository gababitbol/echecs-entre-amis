// Banque d'accroches de 6 s (démo sur le mat de Légal ; devant chaque leçon via tools/build-timeline.mjs, en rotation).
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
export const BANQUE = ["stop", "fin", "interdit", "devine", "defi", "avantapres", "zoom", "chrono", "provoque"] as const;
export type TypeAccroche = (typeof BANQUE)[number];
export type AccrocheData = {
  type: TypeAccroche;
  duree: number;
  positions: Pos[]; // 0 = départ, puis après chaque coup (la dernière = le mat)
  flip?: boolean; // tu joues les noirs
  mat: string; // case du roi maté
  coups: number; // « Mat en N coups »
  stop?: { idx: number; from: string; to: string; texte: string }; // le coup « ?? » (positions[idx] = juste avant) ; texte = STOP ! seulement
  autre?: { from: string; to: string }; // DEVINE ! : l'autre coup proposé
  heros?: { sq: string; nom: string }; // LE PIÈGE EN 1 IMAGE : la pièce qui va tout détruire (case dans positions[stop.idx])
  gagne?: { from: string; to: string }; // le coup qui punit l'erreur (CHRONO)
  voix: { src: string; dur: number };
  lien?: { src: string; dur: number }; // réplique du Fou pendant la transition
};
const P = (i: number) => LEGAL[i].pos as unknown as Pos;
// Contrôle « aucun texte hors écran » : rendu avec { texteSeul: true } → seul le texte est dessiné, sur fond noir
// (tools/verif-textes.mjs vérifie ensuite que rien ne touche les bords, image par image).
const MODE = getInputProps() as { texteSeul?: boolean; plateauSeul?: boolean; sansTampons?: boolean };
export const TEXTE_SEUL = !!MODE.texteSeul;
// Contrôle « aucun texte sur l'échiquier » : { plateauSeul: true } → seuls les plateaux (en blanc) et les bandes opaques (en noir) ;
// { texteSeul: true, sansTampons: true } → le texte sans les gros tampons voulus sur le plateau (STOP !, COUP INTERDIT…).
export const PLATEAU_SEUL = !!MODE.plateauSeul;
const SANS_TAMPONS = !!MODE.sansTampons;
const DECOR_CACHE = TEXTE_SEUL || PLATEAU_SEUL;
const Flash: React.FC<{ o: number }> = ({ o }) => (DECOR_CACHE ? null : <AbsoluteFill style={{ background: "#fff", opacity: o, zIndex: 9 }} />);

// ---------- briques ----------
const BOARD = 1000;
const BX = 40;
const BY = 700;
let FLIP = false; // fixé par chaque accroche avant le rendu du plateau
const xy = (sq: string) => { const x = sq.charCodeAt(0) - 97, y = 8 - Number(sq[1]); return FLIP ? { x: 7 - x, y: 7 - y } : { x, y }; };

const Plateau: React.FC<{ pos: Pos; hide?: string[]; marks?: Record<string, string>; style?: React.CSSProperties; children?: React.ReactNode; taille?: number; x?: number; y?: number }> = ({ pos, hide = [], marks = {}, style, children, taille = BOARD, x: px = BX, y: py = BY }) => {
  const c = taille / 8;
  if (TEXTE_SEUL) return null;
  if (PLATEAU_SEUL) return <div style={{ position: "absolute", left: px, top: py, width: taille, height: taille, background: "#fff", ...style }} />;
  return (
    <div style={{ position: "absolute", left: px, top: py, width: taille, height: taille, borderRadius: 18, overflow: "hidden", boxShadow: "0 30px 80px #0009", ...style }}>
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
const Slam: React.FC<{ at: number; to?: number; children: React.ReactNode; y: number; size?: number; color?: string; rot?: number; bg?: string; tampon?: boolean }> = ({ at, to = 999, children, y, size = 120, color = "#fff", rot = 0, bg, tampon }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < at || f >= to || PLATEAU_SEUL || (tampon && SANS_TAMPONS)) return null;
  const s = spring({ frame: f - at, fps, config: { damping: 11, stiffness: 220 } });
  return (
    <div style={{ position: "absolute", left: 60, right: 60, ...(y < 0 ? { bottom: -y } : { top: y }), textAlign: "center", zIndex: 20, scale: String(Math.min(1.08, interpolate(s, [0, 1], [0.55, 1]))), opacity: at === 0 ? 1 : interpolate(f - at, [0, 3], [0, 1], clamp), rotate: `${rot}deg` }}>
      <span style={{ fontFamily, fontWeight: 800, fontSize: size, lineHeight: 1.02, color, WebkitTextStroke: `${Math.round(size / 18)}px #0b140e`, paintOrder: "stroke", textShadow: "0 10px 0 #0b140e, 0 18px 40px #000c", background: bg, padding: bg ? "6px 28px" : 0, borderRadius: 24, display: "inline-block" }}>
        {children}
      </span>
    </div>
  );
};

// Texte du bas : TOUJOURS dans la bande opaque sous le plateau (jamais sur l'échiquier). Le plateau des accroches finit à y = BY + BOARD.
const BAS = BY + BOARD + 12;
const Bas: React.FC<{ at: number; to?: number; children: React.ReactNode; size?: number; color?: string }> = ({ at, to = 999, children, size = 72, color = "#fff" }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (f < at || f >= to) return null;
  const s = spring({ frame: f - at, fps, config: { damping: 12, stiffness: 220 } });
  if (PLATEAU_SEUL) return <div style={{ position: "absolute", left: 0, right: 0, top: BAS, bottom: 0, background: "#000", zIndex: 30 }} />;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: BAS, bottom: 0, background: TEXTE_SEUL ? "none" : "#0b140e", zIndex: 30, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 60px" }}>
      <span style={{ fontFamily, fontWeight: 800, fontSize: size, lineHeight: 1.05, color, textAlign: "center", scale: String(Math.min(1.04, interpolate(s, [0, 1], [0.7, 1]))), opacity: at === 0 ? 1 : interpolate(f - at, [0, 3], [0, 1], clamp) }}>{children}</span>
    </div>
  );
};

const Fou: React.FC<{ h: string; x: number; y: number; size: number; rot?: number; z?: number; tete?: boolean }> = ({ h, x, y, size, rot = 0, z = 10, tete }) => (DECOR_CACHE ? null :
  <Img src={staticFile(`fou/${tete ? "tete-" : ""}${h}.svg`)} style={{ position: "absolute", left: x, top: y, width: size, height: size, rotate: `${rot}deg`, zIndex: z, filter: "drop-shadow(0 24px 40px #000b)" }} />
);

const Son: React.FC<{ at: number; src: string; volume?: number }> = ({ at, src, volume = 1 }) => (
  <Sequence from={at} layout="none"><Audio src={staticFile(src)} volume={volume} /></Sequence>
);

// fond qui bouge toujours (rayons dorés qui tournent)
const Fond: React.FC<{ tint?: string; angle?: number }> = ({ tint = "#10301a", angle }) => {
  const fr = useCurrentFrame();
  const f = angle ?? fr;
  if (DECOR_CACHE) return <AbsoluteFill style={{ background: "#000" }} />;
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
          {!PLATEAU_SEUL && <div style={{ position: "absolute", left: 60, top: 560, fontFamily, fontWeight: 800, fontSize: 110, color: "#fff", opacity: f % 10 < 6 ? 1 : 0.3 }}>◀◀</div>}
        </AbsoluteFill>
      )}
      {f < 58 && !SANS_TAMPONS && !PLATEAU_SEUL && (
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
      <Plateau pos={a.positions[st.idx]} marks={{ [st.to]: blink, [st.from]: `${GOLD}aa` }} style={{ scale: String(interpolate(f, [0, 180], [1.05, 1.12])), transformOrigin: "50% 100%" }}>
        <svg width={BOARD} height={BOARD} style={{ position: "absolute", left: 0, top: 0, zIndex: 6 }}>
          <line x1={(A.x + 0.5) * c} y1={(A.y + 0.5) * c} x2={(B.x + 0.5) * c - Math.sign(B.x - A.x) * 50} y2={(B.y + 0.5) * c - Math.sign(B.y - A.y) * 50} stroke={RED} strokeWidth={26} strokeLinecap="round" opacity={0.9} />
        </svg>
      </Plateau>
      <Fou h="choque" x={540 - size / 2 + petit * 300} y={interpolate(petit, [0, 1], [60, -20])} size={size} z={12} rot={Math.sin(f * 1.3) * 4 * (1 - petit)} />
      <Slam at={0} to={110} y={1080} size={230} color={RED} rot={-6} tampon>STOP{"\u00a0"}!</Slam>
      <Bas at={30} to={110} size={84}>{st.texte}</Bas>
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

// ---------- outils communs aux accroches de la banque ----------
// Le Fou commence en GRAND (image 0) puis, vers 3,5 s, file dans le coin haut droit (même place que STOP !)
// pour laisser la place à la question de 4 s. La transition le reprend de là.
const COIN = { x: 640, y: -20, s: 405 };
const FouGrand: React.FC<{ h: string; x: number; y: number; s: number; rot?: number }> = ({ h, x, y, s, rot = 0 }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [100, 116], [0, 1], { ...clamp, easing: (u) => u * u * (3 - 2 * u) });
  const { fps } = useVideoConfig();
  const pop = spring({ frame: f, fps, config: { damping: 10, stiffness: 200 } });
  const s0 = s * interpolate(pop, [0, 1], [0.8, 1]);
  return <Fou h={h} x={interpolate(k, [0, 1], [x + (s - s0) / 2, COIN.x])} y={interpolate(k, [0, 1], [y, COIN.y])} size={interpolate(k, [0, 1], [s0, COIN.s])} z={12} rot={rot * (1 - k)} />;
};
// flèche d'une case à une autre, dans un plateau de taille t
const Fleche: React.FC<{ from: string; to: string; color: string; t?: number; w?: number; o?: number }> = ({ from, to, color, t = BOARD, w = 26, o = 0.9 }) => {
  const c = t / 8, A = xy(from), B = xy(to);
  const L = Math.hypot(B.x - A.x, B.y - A.y) || 1, r = 0.42;
  return (
    <svg width={t} height={t} style={{ position: "absolute", left: 0, top: 0, zIndex: 6 }}>
      <line x1={(A.x + 0.5) * c} y1={(A.y + 0.5) * c} x2={(B.x + 0.5 - ((B.x - A.x) / L) * r) * c} y2={(B.y + 0.5 - ((B.y - A.y) / L) * r) * c} stroke={color} strokeWidth={w} strokeLinecap="round" opacity={o} />
      <circle cx={(B.x + 0.5) * c} cy={(B.y + 0.5) * c} r={c * 0.36} fill="none" stroke={color} strokeWidth={w * 0.6} opacity={o} />
    </svg>
  );
};
const Pastille: React.FC<{ sq: string; txt: string; color: string }> = ({ sq, txt, color }) => {
  const c = BOARD / 8, p = xy(sq);
  return <div style={{ position: "absolute", left: (p.x + 0.62) * c, top: (p.y - 0.12) * c, width: 76, height: 76, borderRadius: 40, background: color, color: "#0b140e", fontFamily, fontWeight: 800, fontSize: 56, display: "grid", placeItems: "center", zIndex: 8, boxShadow: "0 6px 16px #000a" }}>{txt}</div>;
};

// ---------- 6. LE COUP INTERDIT ----------
const Interdit: React.FC<{ a?: AccrocheData }> = ({ a = LEGAL_BANQUE }) => {
  const f = useCurrentFrame();
  FLIP = !!a.flip;
  const e = a.stop!;
  const blink = Math.sin(f * 0.8) > 0;
  return (
    <AbsoluteFill style={{ ...secoue(f, 0, 22, 30) }}>
      <Fond tint="#3a0d0d" />
      <Plateau pos={a.positions[e.idx]} marks={{ [e.from]: blink ? `${RED}ee` : `${RED}55`, [e.to]: `${RED}66` }} style={{ scale: String(interpolate(f, [0, 180], [1.04, 1.1])), transformOrigin: "50% 100%" }}>
        {blink && <Fleche from={e.from} to={e.to} color={RED} />}
      </Plateau>
      <FouGrand h="choque" x={-60} y={-40} s={820} rot={Math.sin(f * 1.2) * 4} />
      <Slam at={0} to={108} y={1060} size={150} color={RED} rot={-7} bg="#0b140ecc" tampon>COUP INTERDIT</Slam>
      <Bas at={30} to={108} size={84}>Si tu joues ça… t'es mort.</Bas>
      <Slam at={110} y={300} size={110} color={GOLD}>Tu sais pourquoi{"\u00a0"}?</Slam>
      <Son at={0} src="sfx/buzzer.wav" volume={0.8} />
      <Son at={0} src="sfx/impact.wav" />
      <Son at={6} src="voices-fou/accroches/interdit.mp3" />
      <Son at={110} src="sfx/ding.wav" volume={0.5} />
    </AbsoluteFill>
  );
};

// ---------- 7. DEVINE ! (A ou B) ----------
const Devine: React.FC<{ a?: AccrocheData }> = ({ a = LEGAL_BANQUE }) => {
  const f = useCurrentFrame();
  FLIP = !!a.flip;
  const e = a.stop!, o = a.autre!;
  // l'erreur n'est pas toujours A : ça dépend de la leçon
  const inv = a.positions.length % 2 === 1;
  const [A, B] = inv ? [o, e] : [e, o];
  const fl = (k: number) => interpolate(f, [k, k + 8], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ ...secoue(f, 0, 18, 26) }}>
      <Fond tint="#0d2a3a" />
      <Plateau pos={a.positions[e.idx]} marks={{ [A.from]: `${GOLD}88`, [B.from]: "#60a5fa88" }}>
        <div style={{ opacity: fl(16) }}><Fleche from={A.from} to={A.to} color={GOLD} /></div>
        <div style={{ opacity: fl(30) }}><Fleche from={B.from} to={B.to} color="#60a5fa" /></div>
        {f >= 16 && <Pastille sq={A.to} txt="A" color={GOLD} />}
        {f >= 30 && <Pastille sq={B.to} txt="B" color="#60a5fa" />}
      </Plateau>
      <FouGrand h="concentre" x={-60} y={-40} s={800} rot={Math.sin(f * 0.5) * 5} />
      <Bas at={0} to={108} size={120} color={GOLD}>DEVINE{"\u00a0"}!</Bas>
      <Slam at={110} y={300} size={110} color={GOLD}>A ou B{"\u00a0"}? Lequel tu joues{"\u00a0"}?</Slam>
      <Bas at={124} size={76}>Réponds en commentaire{"\u00a0"}!</Bas>
      <Son at={0} src="sfx/impact.wav" />
      <Son at={0} src="sfx/grelots.wav" volume={0.6} />
      <Son at={16} src="sfx/move.wav" />
      <Son at={30} src="sfx/move.wav" />
      <Son at={40} src="voices-fou/accroches/devine.mp3" />
    </AbsoluteFill>
  );
};

// ---------- 8. LE FOU CONTRE TOI ----------
const Defi: React.FC<{ a?: AccrocheData }> = ({ a = LEGAL_BANQUE }) => {
  const f = useCurrentFrame();
  FLIP = !!a.flip;
  const e = a.stop!;
  // le Fou face caméra, en très grand ; l'échiquier (juste après l'erreur) reste visible dessous
  const rap = interpolate(f, [0, 12], [1.25, 1], { ...clamp, easing: (u) => 1 - Math.pow(1 - u, 3) });
  const halo = 0.5 + 0.5 * Math.sin(f * 0.25);
  return (
    <AbsoluteFill style={{ ...secoue(f, 0, 16, 24) }}>
      <Fond tint="#2a1240" />
      <Plateau pos={a.positions[e.idx + 1]} style={{ boxShadow: `0 0 ${40 + 60 * halo}px ${GOLD}88, 0 30px 80px #0009` }} />
      <div style={{ scale: String(rap), transformOrigin: "50% 20%" }}>
        <FouGrand h="moqueur" x={60} y={-60} s={960} rot={Math.sin(f * 0.6) * 3} />
      </div>
      <Bas at={0} to={108} size={100} color={GOLD}>Le Fou contre TOI.</Bas>
      <Slam at={110} y={300} size={120}>Tu trouves{"\u00a0"}? Moi oui.</Slam>
      <Son at={0} src="sfx/impact.wav" />
      <Son at={0} src="sfx/boing.wav" volume={0.6} />
      <Son at={110} src="voices-fou/accroches/defi.mp3" />
    </AbsoluteFill>
  );
};

// ---------- 9. AVANT / APRÈS ----------
const AvantApres: React.FC<{ a?: AccrocheData }> = ({ a = LEGAL_BANQUE }) => {
  const f = useCurrentFrame();
  FLIP = !!a.flip;
  const { fps } = useVideoConfig();
  const last = a.positions.length - 1;
  const T = 500, Y = 840;
  const claque = spring({ frame: f - 14, fps, config: { damping: 10, stiffness: 220 } });
  return (
    <AbsoluteFill style={{ ...secoue(f, 14, 34, 30) }}>
      <AbsoluteFill style={{ right: 540 }}><Fond tint="#10301a" /></AbsoluteFill>
      <AbsoluteFill style={{ left: 540 }}><Fond tint="#3a0d0d" /></AbsoluteFill>
      {!TEXTE_SEUL && <div style={{ position: "absolute", left: 536, top: 0, width: 8, height: 1920, background: "#fff", zIndex: 4, boxShadow: "0 0 30px #fff" }} />}
      <Plateau pos={a.positions[0]} taille={T} x={20} y={Y} />
      <Plateau pos={a.positions[last]} taille={T} x={560} y={Y} marks={{ [a.mat]: `${RED}dd` }} style={{ scale: String(f < 14 ? 0 : Math.min(1.06, claque)), rotate: `${interpolate(claque, [0, 1], [-12, 0])}deg` }} />
      <FouGrand h="mdr" x={140} y={-60} s={800} rot={Math.sin(f * 0.9) * 5} />
      <div style={{ position: "absolute", left: 20, width: T, top: Y - 110, textAlign: "center", fontFamily, fontWeight: 800, fontSize: 76, color: "#fff", zIndex: 20, WebkitTextStroke: "5px #0b140e", paintOrder: "stroke" }}>AVANT</div>
      {f >= 14 && <div style={{ position: "absolute", left: 560, width: T, top: Y - 110, textAlign: "center", fontFamily, fontWeight: 800, fontSize: 76, color: RED, zIndex: 20, WebkitTextStroke: "5px #0b140e", paintOrder: "stroke" }}>APRÈS</div>}
      <Slam at={30} to={108} y={-120} size={100} color={GOLD}>{a.coups} coups plus tard…</Slam>
      <Slam at={110} y={300} size={110}>Comment c'est possible{"\u00a0"}?</Slam>
      <Son at={0} src="sfx/impact.wav" />
      <Son at={14} src="sfx/capture.wav" />
      <Son at={14} src="sfx/boing.wav" volume={0.5} />
      <Son at={110} src="voices-fou/accroches/avantapres.mp3" />
    </AbsoluteFill>
  );
};

// ---------- 10. LE PIÈGE EN 1 IMAGE ----------
const Zoom: React.FC<{ a?: AccrocheData }> = ({ a = LEGAL_BANQUE }) => {
  const f = useCurrentFrame();
  FLIP = !!a.flip;
  const h = a.heros!, p = xy(h.sq), c = BOARD / 8;
  // gros plan sur la pièce, puis on recule d'un coup pour voir tout l'échiquier
  const z = interpolate(f, [0, 44, 66], [3.4, 3.1, 1], { ...clamp, easing: (u) => u * u * (3 - 2 * u) });
  const ox = BX + (p.x + 0.5) * c, oy = BY + (p.y + 0.5) * c;
  const glow = 0.5 + 0.5 * Math.sin(f * 0.6);
  return (
    <AbsoluteFill style={{ ...secoue(f, 44, 66, 18) }}>
      <Fond tint="#3a2a08" />
      <div style={{ position: "absolute", inset: 0, scale: String(z), transformOrigin: `${ox}px ${oy}px`, translate: `${(540 - ox) * ((z - 1) / 2.4)}px ${(1150 - oy) * ((z - 1) / 2.4)}px` }}>
        <Plateau pos={a.positions[a.stop!.idx]} marks={{ [h.sq]: `${GOLD}${glow > 0.5 ? "ee" : "88"}` }} />
      </div>
      <FouGrand h="moqueur" x={-60} y={-40} s={760} rot={Math.sin(f * 0.7) * 4} />
      <Bas at={0} to={108} size={80} color={GOLD}>{h.nom} va tout détruire.</Bas>
      <Slam at={110} y={300} size={120}>Tu vois comment{"\u00a0"}?</Slam>
      <Son at={0} src="sfx/impact.wav" />
      <Son at={2} src="voices-fou/accroches/zoom.mp3" />
      <Son at={44} src="sfx/whoosh.wav" />
      <Son at={110} src="sfx/ding.wav" volume={0.5} />
    </AbsoluteFill>
  );
};

// ---------- 4. CHRONO (corrigé : Fou en grand dès l'image 0, échiquier visible) ----------
const Chrono: React.FC<{ a?: AccrocheData }> = ({ a = LEGAL_BANQUE }) => {
  const f = useCurrentFrame();
  FLIP = !!a.flip;
  const { fps } = useVideoConfig();
  const n = f < 24 ? null : f < 52 ? 3 : f < 80 ? 2 : f < 108 ? 1 : 0;
  const local = (f - 24) % 28;
  const pop = spring({ frame: local, fps, config: { damping: 9, stiffness: 240 } });
  const ongles = Math.sin(f * 2.4) * 8;
  const fini = f >= 108;
  const g = a.gagne;
  return (
    <AbsoluteFill style={{ ...secoue(f, 0, 14, 24), ...(fini ? secoue(f, 108, 124, 30) : {}) }}>
      <Fond tint={fini ? "#3a0d0d" : "#10301a"} />
      <Plateau pos={a.positions[a.stop!.idx + 1]} marks={fini && g ? { [g.from]: `${GOLD}cc`, [g.to]: `${GOLD}cc` } : {}} style={{ scale: String(1 + 0.025 * Math.sin(f * 0.4)), transformOrigin: "50% 100%" }}>
        {fini && g && <Fleche from={g.from} to={g.to} color={GOLD} />}
      </Plateau>
      <FouGrand h="concentre" x={-120 + ongles} y={-40} s={820} rot={ongles * 0.6} />
      <Bas at={0} to={108} size={80}>Trouve le mat en 3{"\u00a0"}secondes{"\u00a0"}!</Bas>
      {n !== null && n > 0 && !PLATEAU_SEUL && (
        <div style={{ position: "absolute", right: 30, top: 240, width: 400, height: 400, zIndex: 20, display: "grid", placeItems: "center", scale: String(Math.min(1.06, interpolate(pop, [0, 1], [0.5, 1]))) }}>
          <svg width={400} height={400} style={{ position: "absolute" }}>
            <circle cx={200} cy={200} r={180} fill="#0b140e" stroke="#ffffff33" strokeWidth={22} />
            <circle cx={200} cy={200} r={180} fill="none" stroke={n === 1 ? RED : GOLD} strokeWidth={22} strokeDasharray={1131} strokeDashoffset={1131 * (local / 28)} transform="rotate(-90 200 200)" />
          </svg>
          <span style={{ position: "relative", fontFamily, fontWeight: 800, fontSize: 270, color: n === 1 ? RED : "#fff", lineHeight: 1 }}>{n}</span>
        </div>
      )}
      <Slam at={108} to={999} y={1080} size={130} color={RED} rot={-5} tampon>TEMPS ÉCOULÉ{"\u00a0"}!</Slam>
      <Slam at={116} y={300} size={110} color={GOLD}>Tu l'as vu{"\u00a0"}? Regarde.</Slam>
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

// ---------- 5. LE FOU PROVOQUE (corrigé : échiquier visible dès l'image 0) ----------
const Provoque: React.FC<{ a?: AccrocheData }> = ({ a = LEGAL_BANQUE }) => {
  const f = useCurrentFrame();
  FLIP = !!a.flip;
  const e = a.stop!;
  const SNAP = 100;
  const apres = f >= SNAP;
  const tete = interpolate(f, [0, SNAP], [880, 980]);
  const flash = interpolate(f - SNAP, [0, 2, 8], [0, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ ...(apres ? secoue(f, SNAP, SNAP + 16, 26) : {}) }}>
      <Fond tint="#2a3a08" />
      <Plateau pos={a.positions[e.idx]} marks={{ [e.to]: `${RED}99`, [e.from]: `${GOLD}99` }} style={{ scale: String(apres ? 1.04 : 1), transformOrigin: "50% 100%" }}>
        {apres && <Fleche from={e.from} to={e.to} color={RED} />}
      </Plateau>
      {!apres ? (
        <Fou tete h="moqueur" x={540 - tete / 2 + Math.sin(f * 0.25) * 12} y={-60} size={tete} rot={Math.sin(f * 0.3) * 3} z={12} />
      ) : (
        <FouGrand h="moqueur" x={340} y={-40} s={700} />
      )}
      <Flash o={flash * 0.85} />
      <Bas at={0} to={SNAP} size={80}>Tu tombes dans ce piège, toi{"\u00a0"}?</Bas>
      <Slam at={60} to={SNAP} y={1050} size={120} color={GOLD} rot={-4} bg="#0b140ecc" tampon>Parie que oui.</Slam>
      <Slam at={110} y={300} size={110}>Alors, tu le joues, ce coup{"\u00a0"}?</Slam>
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
  stop: { idx: 9, from: "g4", to: "d1", texte: "Ne prends PAS cette dame !" } };
// données de démo communes aux nouvelles accroches (mat de Légal)
const LEGAL_BANQUE: AccrocheData = { ...LEGAL_STOP, type: "interdit", stop: { idx: 9, from: "g4", to: "d1", texte: "" },
  autre: { from: "d6", to: "e5" }, heros: { sq: "c3", nom: "Ce cavalier" }, gagne: { from: "c4", to: "f7" } };

// Accroche placée devant une leçon : celle choisie par la rotation (tools/build-timeline.mjs)
const PAR_TYPE: Record<TypeAccroche, React.FC<{ a?: AccrocheData }>> = {
  stop: Stop, fin: FinDabord, interdit: Interdit, devine: Devine, defi: Defi, avantapres: AvantApres, zoom: Zoom, chrono: Chrono, provoque: Provoque,
};
export const AccrocheLecon: React.FC<{ a: AccrocheData }> = ({ a }) => {
  const A = PAR_TYPE[a.type];
  return <A a={a} />;
};

export const ACCROCHES = {
  "accroche-1-fin-dabord": FinDabord, "accroche-2-stop": Stop, "accroche-3-dame-explose": Explose, "accroche-4-chrono": Chrono, "accroche-5-fou-provoque": Provoque,
  "accroche-6-coup-interdit": Interdit, "accroche-7-devine": Devine, "accroche-8-fou-contre-toi": Defi, "accroche-9-avant-apres": AvantApres, "accroche-10-piege-1-image": Zoom,
} as const;

// ---------- Transition accroche → leçon, en 3 temps (2,6 s) ----------
// a. FIGE (1 s) : tout s'arrête, la musique aussi ; le Fou dit « On rembobine ! » seul.
// b. REMBOBINE (1 s) : disque tourné à l'envers ; l'échiquier fait un tour complet en allant à sa place de leçon,
//    les pièces repartent en arrière en glissant, ◀◀ et image qui défile vite.
// c. FONDU (0,6 s) : fond de l'accroche → fond de la leçon, la musique repart, le Fou sort par le haut ; Hugo enchaîne.
export const FIGE = 30;
export const REMBOBINE = 30;
export const FONDU = 18;
export const TRANSITION = FIGE + REMBOBINE + FONDU;
export const FOU_LIEN = 0; // le Fou est sorti à la fin de la transition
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

// position et plateau affichés à la fin de chaque accroche (là où la transition les reprend)
const finAccroche = (a: AccrocheData): { pos: Pos; r: Rect; tint: string; question: React.ReactNode } => {
  const n = BOARD, e = a.stop;
  const r = (z: number) => ({ left: BX - (n * (z - 1)) / 2, top: BY - (n * (z - 1)) / 2, size: n * z });
  const q = (t: string, col = "#fff", size = 110) => <Slam at={-99} y={300} size={size} color={col}>{t}</Slam>;
  switch (a.type) {
    case "stop": return { pos: a.positions[e!.idx], r: r(1.12), tint: "#3a0d0d", question: q("Pourquoi ? Regarde bien…", GOLD) };
    case "fin": return { pos: a.positions[0], r: r(1), tint: "#3a2a08", question: <Slam at={-99} y={540} size={120}>On rembobine{"\u00a0"}?</Slam> };
    case "interdit": return { pos: a.positions[e!.idx], r: r(1.1), tint: "#3a0d0d", question: q("Tu sais pourquoi ?", GOLD) };
    case "devine": return { pos: a.positions[e!.idx], r: r(1), tint: "#0d2a3a", question: q("A ou B ? Lequel tu joues ?", GOLD) };
    case "defi": return { pos: a.positions[e!.idx + 1], r: r(1), tint: "#2a1240", question: q("Tu trouves ? Moi oui.", "#fff", 120) };
    case "avantapres": return { pos: a.positions[a.positions.length - 1], r: { left: 560, top: 840, size: 500 }, tint: "#3a0d0d", question: q("Comment c'est possible ?") };
    case "zoom": return { pos: a.positions[e!.idx], r: r(1), tint: "#3a2a08", question: q("Tu vois comment ?", "#fff", 120) };
    case "chrono": return { pos: a.positions[e!.idx + 1], r: r(1), tint: "#3a0d0d", question: q("Tu l'as vu ? Regarde.", GOLD) };
    case "provoque": return { pos: a.positions[e!.idx], r: r(1.04), tint: "#2a3a08", question: q("Alors, tu le joues, ce coup ?") };
  }
};

export const TransitionAccroche: React.FC<{ a: AccrocheData; fond: React.ReactNode; cible: Rect }> = ({ a, fond, cible }) => {
  const f = useCurrentFrame();
  FLIP = !!a.flip;
  const fin = finAccroche(a);
  const doux = (u: number) => u * u * (3 - 2 * u);
  // b. rembobinage : 0 → 1 entre FIGE et FIGE + REMBOBINE
  const t = interpolate(f, [FIGE, FIGE + REMBOBINE], [0, 1], { ...clamp, easing: doux });
  const enRew = f >= FIGE && f < FIGE + REMBOBINE;
  // c. fondu du fond
  const fondu = interpolate(f, [FIGE + REMBOBINE, TRANSITION], [0, 1], { ...clamp, easing: doux });
  const r0 = fin.r;
  const L = (k: keyof Rect) => interpolate(t, [0, 1], [r0[k], cible[k]]);
  const box = { left: L("left"), top: L("top"), size: L("size") };
  const c = box.size / 8;
  const { out, restes } = glissements(fin.pos, a.positions[0]);
  const tp = (i: number) => interpolate(f, [FIGE + 2 + (i % 6) * 1.5, FIGE + REMBOBINE - 3], [0, 1], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 3) });
  // a. image figée : léger flash blanc, couleurs ternies, petit zoom ; b. défilement rapide (bandes + secousse verticale)
  const gelFlash = interpolate(f, [0, 2, 7], [0, 0.55, 0], clamp);
  const terne = f < FIGE ? 0.55 : enRew ? 0.4 : 1;
  const defile = enRew ? ((f * 137) % 1920) : 0;
  const tremble = enRew ? Math.sin(f * 3.1) * 14 * Math.sin(Math.PI * t) : 0;
  // angle des rayons : figé pendant a, tourne vite à l'envers pendant b (rembobinage)
  const angle = 179 - interpolate(f, [FIGE, FIGE + REMBOBINE], [0, 160], clamp);
  return (
    <AbsoluteFill>
      {!TEXTE_SEUL && <AbsoluteFill style={{ opacity: fondu }}>{fond}</AbsoluteFill>}
      <AbsoluteFill style={{ opacity: 1 - fondu, filter: `saturate(${terne})` }}><Fond tint={fin.tint} angle={angle} /></AbsoluteFill>
      {/* a. la question de 4 s reste figée, puis s'efface quand le rembobinage démarre */}
      <AbsoluteFill style={{ opacity: interpolate(f, [FIGE, FIGE + 6], [1, 0], clamp), zIndex: 20 }}>{fin.question}</AbsoluteFill>
      {!TEXTE_SEUL && (
        <div style={{ position: "absolute", left: box.left, top: box.top + tremble, width: box.size, height: box.size, borderRadius: interpolate(t, [0, 1], [18, 8]), overflow: "hidden", boxShadow: "0 30px 80px #0009", rotate: `${-360 * t}deg`, filter: `saturate(${terne})` }}>
          {Array.from({ length: 64 }, (_, i) => {
            const x = i % 8, y = Math.floor(i / 8);
            return <div key={i} style={{ position: "absolute", left: x * c, top: y * c, width: c, height: c, background: (x + y) % 2 ? C.dark : C.light }} />;
          })}
          {out.map((p, i) => {
            const B = xy(p.to), A = p.from ? xy(p.from) : B, k = tp(i);
            return <Img key={p.to} src={staticFile(`pieces/${p.pc}.svg`)} style={{ position: "absolute", left: (A.x + (B.x - A.x) * k) * c, top: (A.y + (B.y - A.y) * k) * c, width: c, height: c, opacity: p.from ? 1 : k }} />;
          })}
          {restes.map((p) => {
            const A = xy(p.from);
            return <Img key={"r" + p.from} src={staticFile(`pieces/${p.pc}.svg`)} style={{ position: "absolute", left: A.x * c, top: A.y * c, width: c, height: c, opacity: 1 - t }} />;
          })}
        </div>
      )}
      {!TEXTE_SEUL && gelFlash > 0 && <AbsoluteFill style={{ background: "#fff", opacity: gelFlash, zIndex: 30 }} />}
      {/* b. image qui défile vite : grosses bandes qui remontent + lignes de balayage */}
      {!TEXTE_SEUL && enRew && (
        <AbsoluteFill style={{ zIndex: 25, pointerEvents: "none" }}>
          <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, #ffffff16 0 3px, transparent 3px 9px)", translate: `0 ${(f * 23) % 9}px` }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: 1920 - defile, height: 140, background: "linear-gradient(#ffffff00, #ffffff30, #ffffff00)" }} />
          <div style={{ position: "absolute", left: 0, right: 0, top: (2900 - defile) % 1920, height: 70, background: "linear-gradient(#ffffff00, #ffffff22, #ffffff00)" }} />
        </AbsoluteFill>
      )}
      {enRew && <div style={{ position: "absolute", left: 0, right: 0, top: 1460, textAlign: "center", fontFamily, fontWeight: 800, fontSize: 200, color: "#fff", opacity: f % 6 < 4 ? 1 : 0.35, zIndex: 26, textShadow: "0 8px 30px #000c" }}>◀◀</div>}
      <Son at={FIGE} src="sfx/vinyle.wav" volume={0.55} />
    </AbsoluteFill>
  );
};

// Le Fou qui fait le lien : figé là où l'accroche l'a laissé, il dit « On rembobine ! » (seul, pendant a),
// file dans la bande du haut pendant le rembobinage (b), puis sort par le haut (c).
export const FouLien: React.FC<{ a: AccrocheData }> = ({ a }) => {
  const f = useCurrentFrame();
  const fin = a.type === "fin" ? { x: -60, y: -40, s: 520 } : COIN;
  const band = { x: 10, y: -40, s: 300 };
  const k = interpolate(f, [FIGE, FIGE + REMBOBINE], [0, 1], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 3) });
  const sort = interpolate(f, [FIGE + REMBOBINE, TRANSITION], [0, 1], { ...clamp, easing: (x) => x * x });
  const x = interpolate(k, [0, 1], [fin.x, band.x]), s = interpolate(k, [0, 1], [fin.s, band.s]);
  const y = interpolate(k, [0, 1], [fin.y, band.y]) - sort * 420;
  const parle = f < FIGE;
  const bulle = interpolate(f, [2, 6, FIGE, FIGE + 4], [0, 1, 1, 0], clamp);
  // la bulle : à droite du Fou (La fin d'abord) ou sous lui, à gauche (Fou dans le coin haut droit)
  const bulleXY = a.type === "fin" ? { left: 400, top: 140 } : { left: 360, top: 555 };
  return (
    <AbsoluteFill style={{ zIndex: 50, pointerEvents: "none" }}>
      <Fou h="moqueur" x={x} y={y + (parle ? Math.sin(f / 2) * 8 : 0)} size={s} z={50} rot={parle ? Math.sin(f / 3) * 5 : 0} />
      <div style={{ position: "absolute", ...bulleXY, opacity: bulle, scale: String(Math.min(1.05, 0.6 + bulle * 0.45)), zIndex: 51 }}>
        <span style={{ display: "inline-block", background: "#fff", color: "#0c1a10", fontFamily, fontWeight: 800, fontSize: 72, lineHeight: 1.05, padding: "18px 30px", borderRadius: 30, boxShadow: "0 10px 30px #0008", whiteSpace: "nowrap" }}>On rembobine{"\u00a0"}!</span>
      </div>
    </AbsoluteFill>
  );
};
