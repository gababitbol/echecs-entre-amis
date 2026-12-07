import React from "react";
import { Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, LessonVideoData, Piece } from "./types";

// Déroulé d'un coup (en images depuis ply.start) :
//   0 → ANTIC   la pièce qui va jouer s'allume et se soulève, son trajet apparaît en pointillés
//   ANTIC → ARRIVE   elle glisse jusqu'à sa case
// tempo = 2 pour la version lente (×0,5) : les pièces bougent deux fois moins vite, la voix ne change pas
export const T = (data: { tempo?: number; pas?: boolean }, ply?: { hold: number }) => {
  const f = data.tempo ?? 1;
  // pas à pas : la flèche a le temps d'apparaître (0,7 s) avant que la pièce glisse
  if (data.pas) return { ANTIC: 22, MOVE_FRAMES: 22, ARRIVE: 44 };
  let ANTIC = Math.round(10 * f);
  let MOVE_FRAMES = Math.round(22 * f);
  // coup très court (avance rapide des vidéos courtes) : l'animation se resserre pour tenir dedans
  if (ply) {
    const k = Math.min(1, ply.hold / (ANTIC + MOVE_FRAMES + 12));
    ANTIC = Math.max(3, Math.round(ANTIC * k));
    MOVE_FRAMES = Math.max(8, Math.round(MOVE_FRAMES * k));
  }
  return { ANTIC, MOVE_FRAMES, ARRIVE: ANTIC + MOVE_FRAMES };
};
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Coordonnées (en cases) d'une case, selon le côté vers lequel le plateau est tourné
export function squareXY(sq: string, flipped: boolean) {
  const file = sq.charCodeAt(0) - 97;
  const rank = Number(sq[1]) - 1;
  return flipped ? { x: 7 - file, y: rank } : { x: file, y: 7 - rank };
}

// Couleur d'un camp : doré pour « toi », bleu pour l'adversaire
export const sideColor = (data: LessonVideoData, color: "w" | "b") =>
  (color === "w") === (data.meta.couleur === "blancs") ? C.me : C.them;

// État du plateau à l'image `frame`
function boardAt(data: LessonVideoData, frame: number) {
  const pos = new Map<string, string>(data.pieces.map((p) => [p.id, p.square]));
  const types = new Map<string, string>(data.pieces.map((p) => [p.id, p.type]));
  const gone = new Map<string, number>(); // pièce prise → image de la prise
  let current = -1;
  for (const [i, ply] of data.plies.entries()) {
    if (frame < ply.start) break;
    current = i;
    for (const m of ply.moves) pos.set(m.id, m.to);
    if (ply.removed) gone.set(ply.removed, ply.start + T(data, ply).ARRIVE - 3);
    if (ply.promotion && frame >= ply.start + T(data, ply).ARRIVE) types.set(ply.promotion.id, ply.promotion.type);
  }
  return { pos, types, gone, current };
}

// Cases prononcées par la voix (« f7 », « e5 »…) → image où elles sont dites
function spokenSquares(data: LessonVideoData) {
  const out: { sq: string; at: number }[] = [];
  for (const v of data.voices)
    for (const w of v.words ?? []) {
      const m = w.w.match(/^[«(]?([a-h][1-8])[».,;:!?…)]*$/);
      if (m) out.push({ sq: m[1], at: v.start + w.s });
    }
  return out;
}

export const Board: React.FC<{ data: LessonVideoData; size: number }> = ({ data, size }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const flipped = data.meta.couleur === "noirs";
  const cell = size / 8;
  const { pos, types, gone, current } = boardAt(data, frame);
  const ply = current >= 0 ? data.plies[current] : null;
  const { ANTIC, ARRIVE } = T(data, ply ?? undefined);
  const local = ply ? frame - ply.start : 0;
  const start = data.scenes.boardStart;
  const mover = ply ? sideColor(data, ply.color) : C.accent;
  const arrived = interpolate(local, [ARRIVE - 4, ARRIVE + 4], [0, 1], clamp);

  // ---- cases + coordonnées
  const squares: React.ReactNode[] = [];
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const light = (x + y) % 2 === 0;
      const appear = interpolate(frame, [start - 30 + (x + y) * 1.2, start - 18 + (x + y) * 1.2], [0, 1], clamp);
      const file = String.fromCharCode(97 + (flipped ? 7 - x : x));
      const rank = flipped ? y + 1 : 8 - y;
      const coord: React.CSSProperties = { position: "absolute", fontSize: cell * 0.2, fontWeight: 700, color: light ? C.dark : C.light, lineHeight: 1 };
      squares.push(
        <div
          key={`${x}${y}`}
          style={{
            position: "absolute",
            left: x * cell,
            top: y * cell,
            width: cell,
            height: cell,
            background: light ? C.light : C.dark,
            opacity: appear,
            scale: String(interpolate(appear, [0, 1], [0.6, 1])),
          }}
        >
          {x === 0 && <span style={{ ...coord, left: cell * 0.06, top: cell * 0.06 }}>{rank}</span>}
          {y === 7 && <span style={{ ...coord, right: cell * 0.07, bottom: cell * 0.05 }}>{file}</span>}
        </div>,
      );
    }

  const cellBox = (sq: string, extra: React.CSSProperties, key: string) => {
    const { x, y } = squareXY(sq, flipped);
    return <div key={key} style={{ position: "absolute", left: x * cell, top: y * cell, width: cell, height: cell, ...extra }} />;
  };

  // ---- surbrillances
  const marks: React.ReactNode[] = [];
  if (ply) {
    const m = ply.moves[0];
    const tint = ply.mark === "??" ? "rgba(239,68,68,0.55)" : ply.mark === "!" ? "rgba(34,197,94,0.5)" : `${mover}88`;
    // case de départ : allumée dès l'annonce du coup
    marks.push(cellBox(m.from, { background: tint, opacity: interpolate(local, [0, 6], [0, 1], clamp) }, "from"));
    // case d'arrivée : une cible qui l'attend, puis pleine quand la pièce arrive
    const pulse = 0.5 + 0.5 * Math.sin(local / 3);
    marks.push(
      cellBox(
        m.to,
        {
          boxShadow: `inset 0 0 0 ${cell * 0.07}px ${mover}`,
          opacity: interpolate(local, [2, 8], [0, 1], clamp) * (1 - arrived) * (0.6 + 0.4 * pulse),
          borderRadius: cell * 0.12,
        },
        "target",
      ),
    );
    marks.push(cellBox(m.to, { background: tint, opacity: arrived }, "to"));
    if (ply.check && ply.king) {
      const beat = 0.65 + 0.35 * Math.sin((local / fps) * Math.PI * 3);
      marks.push(
        cellBox(
          ply.king,
          {
            background: "radial-gradient(circle, rgba(239,68,68,0.95) 0%, rgba(239,68,68,0.5) 45%, transparent 75%)",
            opacity: interpolate(local, [ARRIVE - 2, ARRIVE + 6], [0, 1], clamp) * (ply.mate ? 1 : beat),
          },
          "check",
        ),
      );
    }
  }

  // ---- cases nommées par la voix : elles s'allument au moment où on les entend
  const said = spokenSquares(data)
    .filter((s) => frame >= s.at - 2 && frame < s.at + 40)
    .map((s, i) => {
      const k = frame - s.at;
      const o = interpolate(k, [-2, 4, 28, 40], [0, 1, 1, 0], clamp);
      const r = interpolate(k, [-2, 8], [0.4, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
      return cellBox(
        s.sq,
        {
          opacity: o,
          scale: String(r),
          borderRadius: cell * 0.16,
          background: "rgba(255,255,255,0.28)",
          boxShadow: `inset 0 0 0 ${cell * 0.06}px #ffffff, 0 0 ${cell * 0.4}px rgba(255,255,255,0.7)`,
          zIndex: 4,
        },
        `said-${i}`,
      );
    });

  // ---- trajet du coup en pointillés (on voit d'où part la pièce et où elle va)
  let path: React.ReactNode = null;
  if (ply && local < ARRIVE + 12) {
    const m = ply.moves[0];
    const a = squareXY(m.from, flipped);
    const b = squareXY(m.to, flipped);
    const ax = (a.x + 0.5) * cell;
    const ay = (a.y + 0.5) * cell;
    const bx = (b.x + 0.5) * cell;
    const by = (b.y + 0.5) * cell;
    const grow = interpolate(local, [1, ANTIC], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    const fade = interpolate(local, [ARRIVE, ARRIVE + 12], [1, 0], clamp);
    path = (
      <g opacity={0.9 * fade}>
        <line
          x1={ax}
          y1={ay}
          x2={ax + (bx - ax) * grow}
          y2={ay + (by - ay) * grow}
          stroke={mover}
          strokeWidth={cell * 0.07}
          strokeDasharray={`${cell * 0.14} ${cell * 0.12}`}
          strokeLinecap="round"
        />
        <circle cx={bx} cy={by} r={cell * 0.12 * grow} fill={mover} />
      </g>
    );
  }

  // ---- pièces
  const pieceNodes = data.pieces.map((p: Piece) => {
    const takenAt = gone.get(p.id);
    if (takenAt !== undefined && frame > takenAt + 3) return null;
    const sq = pos.get(p.id)!;
    let { x, y } = squareXY(sq, flipped);
    let lift = 0;
    let glow = 0;
    const mv = ply?.moves.find((mm) => mm.id === p.id);
    if (ply && mv && local < ARRIVE + 8) {
      const a = squareXY(mv.from, flipped);
      const b = squareXY(mv.to, flipped);
      const k = interpolate(local, [ANTIC, ARRIVE], [0, 1], { ...clamp, easing: Easing.bezier(0.6, 0, 0.3, 1) });
      x = a.x + (b.x - a.x) * k;
      y = a.y + (b.y - a.y) * k;
      // soulevée pendant l'annonce et le trajet, posée avec un petit rebond
      lift = interpolate(local, [0, ANTIC, ARRIVE - 4, ARRIVE + 2], [0, 1, 1, 0], clamp);
      glow = interpolate(local, [0, 6, ARRIVE, ARRIVE + 8], [0, 1, 1, 0], clamp);
    }
    const land = ply && mv ? spring({ frame: local - ARRIVE + 2, fps, config: { damping: 8, stiffness: 260 } }) : 1;
    const squash = ply && mv && local >= ARRIVE - 2 ? 1 - 0.06 * Math.sin(land * Math.PI) : 1;
    // entrée des pièces au début : elles tombent une par une
    const order = (p.color === "w" ? 0 : 16) + (p.type === "p" ? 8 : 0);
    // après une accroche de 6 s, les pièces sont déjà là (le rembobinage les a remises en place)
    const drop = data.accroche ? 1 : spring({ frame: frame - start + 8 - order * 0.6, fps, config: { damping: 14, stiffness: 160 } });
    const taken = takenAt !== undefined ? interpolate(frame, [takenAt, takenAt + 3], [1, 0], clamp) : 1;
    const hit = takenAt !== undefined ? interpolate(frame, [takenAt, takenAt + 4, takenAt + 16], [0, 1, 0], clamp) : 0;
    // roi maté : il tombe
    const last = data.plies[data.plies.length - 1];
    const fall =
      last.mate && p.type === "k" && pos.get(p.id) === last.king
        ? interpolate(frame, [last.start + T(data, last).ARRIVE + 24, last.start + T(data, last).ARRIVE + 40], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) })
        : 0;
    const type = types.get(p.id)!;
    const color = sideColor(data, p.color as "w" | "b");
    return (
      <div
        key={p.id}
        style={{
          position: "absolute",
          left: x * cell,
          top: y * cell,
          width: cell,
          height: cell,
          translate: `0px ${interpolate(drop, [0, 1], [-cell * 1.2, 0]) - lift * cell * 0.16}px`,
          scale: `${(1 + lift * 0.16) * (0.3 + 0.7 * taken)} ${(1 + lift * 0.16) * (0.3 + 0.7 * taken) * squash}`,
          rotate: `${fall * 80}deg`,
          opacity: Math.min(drop * 1.5, 1) * taken,
          zIndex: mv ? 6 : 3,
          filter: [
            glow > 0.02 ? `drop-shadow(0 0 ${cell * 0.12 * glow}px ${color})` : "",
            lift > 0.05 ? `drop-shadow(0 ${16 * lift}px ${14 * lift}px rgba(0,0,0,0.45))` : "",
            hit > 0.02 ? `drop-shadow(0 0 ${cell * 0.2 * hit}px ${C.danger})` : "",
          ]
            .join(" ")
            .trim() || undefined,
        }}
      >
        <Img src={staticFile(`pieces/${p.color}${type.toUpperCase()}.svg`)} style={{ width: "100%", height: "100%" }} />
      </div>
    );
  });

  // ---- flèches d'explication (elles se dessinent une fois la pièce posée)
  const arrows =
    ply?.arrows.map(([from, to], i) => {
      const a = squareXY(from, flipped);
      const b = squareXY(to, flipped);
      const ax = (a.x + 0.5) * cell;
      const ay = (a.y + 0.5) * cell;
      const bx = (b.x + 0.5) * cell;
      const by = (b.y + 0.5) * cell;
      const len = Math.hypot(bx - ax, by - ay);
      const draw = interpolate(local, [ARRIVE + 6 + i * 10, ARRIVE + 24 + i * 10], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
      const head = cell * 0.42;
      const ex = ax + (bx - ax) * draw * ((len - head * 0.6) / len);
      const ey = ay + (by - ay) * draw * ((len - head * 0.6) / len);
      const ang = Math.atan2(by - ay, bx - ax);
      const tipX = ax + (bx - ax) * draw;
      const tipY = ay + (by - ay) * draw;
      const color = ply.mark === "??" ? C.danger : C.accent;
      return (
        <g key={i} opacity={draw > 0 ? 0.92 : 0}>
          <line x1={ax} y1={ay} x2={ex} y2={ey} stroke={color} strokeWidth={cell * 0.17} strokeLinecap="round" />
          <polygon
            points={`${tipX},${tipY} ${tipX - head * Math.cos(ang - 0.5)},${tipY - head * Math.sin(ang - 0.5)} ${tipX - head * Math.cos(ang + 0.5)},${tipY - head * Math.sin(ang + 0.5)}`}
            fill={color}
          />
        </g>
      );
    }) ?? null;

  // ---- étiquettes sur le plateau : « ÉCHEC » au-dessus du roi, « ?? » / « ! » sur le coup
  const tags: React.ReactNode[] = [];
  // pendant la pause « À toi de jouer », l'étiquette s'efface pour laisser voir toutes les pièces
  const nextThink = current >= 0 ? data.plies[current + 1]?.think : undefined;
  const tagFade = nextThink !== undefined ? interpolate(frame, [nextThink, nextThink + 10], [1, 0], clamp) : 1;
  const tag = (sq: string, text: string, bg: string, delay: number, key: string, rot: number) => {
    const { x, y } = squareXY(sq, flipped);
    const s = spring({ frame: local - delay, fps, config: { damping: 9, stiffness: 180 } });
    const above = y > 0;
    tags.push(
      <div
        key={key}
        style={{
          position: "absolute",
          left: (x + 0.5) * cell,
          top: above ? y * cell - cell * 0.1 : (y + 1) * cell + cell * 0.1,
          translate: above ? "-50% -100%" : "-50% 0%",
          padding: "6px 18px",
          borderRadius: 16,
          background: bg,
          color: "#fff",
          fontSize: cell * 0.34,
          fontWeight: 800,
          whiteSpace: "nowrap",
          scale: String(s),
          rotate: `${rot}deg`,
          boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
          opacity: tagFade,
          zIndex: 9,
        }}
      >
        {text}
      </div>,
    );
  };
  if (ply?.mark) {
    const bad = ply.mark === "??";
    const { x, y } = squareXY(ply.moves[0].to, flipped);
    const ring = interpolate(local, [ARRIVE, ARRIVE + 18], [0, 1], clamp);
    tags.push(
      <div
        key="ring"
        style={{
          position: "absolute",
          left: (x + 0.5) * cell - cell,
          top: (y + 0.5) * cell - cell,
          width: cell * 2,
          height: cell * 2,
          borderRadius: "50%",
          border: `${8 * (1 - ring)}px solid ${bad ? C.danger : C.good}`,
          scale: String(0.3 + ring * 1.4),
          opacity: local >= ARRIVE ? 1 - ring : 0,
          zIndex: 8,
        }}
      />,
    );
    tag(ply.moves[0].to, bad ? "?? ERREUR" : "! BRAVO", bad ? C.danger : C.good, ARRIVE, "mark", bad ? -6 : 5);
  }
  if (ply?.check && ply.king && !ply.mate && !ply.mark) tag(ply.king, "ÉCHEC !", C.danger, ARRIVE + 4, "check", 0);

  return (
    <div style={{ position: "relative", width: size, height: size, borderRadius: 22, overflow: "hidden", boxShadow: "0 40px 90px rgba(0,0,0,0.6)" }}>
      {squares}
      {marks}
      {said}
      <svg width={size} height={size} style={{ position: "absolute", inset: 0, zIndex: 5 }}>
        {path}
      </svg>
      {pieceNodes}
      <svg width={size} height={size} style={{ position: "absolute", inset: 0, zIndex: 7 }}>
        {arrows}
      </svg>
      {tags}
    </div>
  );
};
