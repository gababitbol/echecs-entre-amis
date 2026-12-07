import React from "react";
import { AccrocheLecon, FOU_LIEN, FouLien, TRANSITION, TransitionAccroche } from "./Accroches";
import { AbsoluteFill, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { loadFont } from "@remotion/google-fonts/Fraunces";
import { Board, T, sideColor, squareXY } from "./Board";
import { C, LessonVideoData } from "./types";
import { FOU_DUREE, Fin, FouDebarque, GrosCoup, GrosTexte, Intro, PhaseBackground, TitreBande, phases, respiration } from "./Vivant";

const { fontFamily } = loadFont("normal", { weights: ["500", "700", "800"], subsets: ["latin", "latin-ext"] });
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const BOARD = 1040; // plateau plus grand : moins de vide en haut et en bas
const BOARD_TOP = 340;
const CATEGORY: Record<string, string> = { "mat-rapide": "MAT RAPIDE", piege: "PIÈGE", "partie-celebre": "PARTIE CÉLÈBRE" };
const END: Record<string, string> = {
  mat: "ÉCHEC ET MAT",
  "gain-dame": "DAME GAGNÉE",
  "gain-piece": "PIÈCE GAGNÉE",
  "gain-materiel": "MATÉRIEL GAGNÉ",
  attaque: "ATTAQUE GAGNANTE",
};

// Accroche de 6 s (STOP ! ou La fin d'abord) placée devant la leçon quand data.accroche existe,
// puis une transition d'≈ 1,2 s (pièces qui reviennent en glissant, fondu du fond, le Fou qui fait le lien).
// La musique de fond court sans coupure d'un bout à l'autre.
export const LessonVideo: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  if (!data.accroche) return <LessonBody data={data} />;
  const a = data.accroche;
  const d = a.duree;
  const total = d + TRANSITION + data.durationInFrames;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <Sequence durationInFrames={d} name="Accroche"><AccrocheLecon a={a} /></Sequence>
      <Sequence from={d} durationInFrames={TRANSITION} name="Transition">
        <TransitionAccroche a={a} fond={<PhaseBackground data={data} />} cible={{ left: (1080 - BOARD) / 2, top: BOARD_TOP, size: BOARD }} />
      </Sequence>
      <Sequence from={d + TRANSITION} name="Leçon"><LessonBody data={data} musique={false} /></Sequence>
      <Sequence from={d} durationInFrames={TRANSITION + FOU_LIEN} name="Le Fou fait le lien"><FouLien a={a} /></Sequence>
      {a.lien && <Sequence from={d + 2} durationInFrames={Math.ceil(a.lien.dur * 30) + 10} layout="none"><Audio src={staticFile(a.lien.src)} /></Sequence>}
      {/* même musique, qui freine comme un disque pendant le rembobinage puis repart (tools/musique-frein.py) */}
      <Audio src={staticFile("music/loop-frein.mp3")} volume={(f) => interpolate(f, [0, 20, total - 40, total], [0, 1, 1, 0], clamp) * 0.17} />
    </AbsoluteFill>
  );
};

const LessonBody: React.FC<{ data: LessonVideoData; musique?: boolean }> = ({ data, musique = true }) => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily, color: C.text }}>
      {data.vivant ? <PhaseBackground data={data} /> : <Background />}
      {data.vivant ? <TitreBande data={data} /> : <Title data={data} />}
      <BoardStage data={data} />
      <PlayerBar data={data} color={data.meta.couleur === "blancs" ? "b" : "w"} top={264} />
      <PlayerBar data={data} color={data.meta.couleur === "blancs" ? "w" : "b"} top={1392} />
      <MovePill data={data} />
      <Captions data={data} />
      <ThinkPrompt data={data} />
      <CaptureFly data={data} />
      <FinalStamp data={data} />
      {data.vivant && (!data.short || data.pas) ? <Fin data={data} /> : <Outro data={data} />}
      <ProgressBar data={data} />
      {data.short && !data.vivant && <HookBanner data={data} />}
      {data.vivant && <Intro data={data} />}
      {data.pas && <GrosCoup data={data} />}
      {data.vivant && <GrosTexte data={data} />}
      {data.vivant && <FouDebarque data={data} />}
      <Watermark />

      {/* Musique de fond (faite maison, libre de droits), discrète sous la voix */}
      {musique && <Audio
        src={staticFile("music/loop.mp3")}
        loop
        volume={(f) => interpolate(f, [0, 20, data.durationInFrames - 40, data.durationInFrames], [0, 1, 1, 0], clamp) * (data.short ? 0.17 : 0.08)}
      />}

      {/* Voix off ElevenLabs */}
      {data.voices.map((v) => (
        <Sequence key={v.src} from={v.start} durationInFrames={v.dur + fps} layout="none">
          <Audio src={staticFile(v.src)} />
        </Sequence>
      ))}

      {/* Bruitages */}
      <Sequence from={0} durationInFrames={fps} layout="none">
        <Audio src={staticFile("sfx/whoosh.wav")} volume={0.5} />
      </Sequence>
      {data.plies.map((p, i) => (
        <React.Fragment key={i}>
          <Sequence from={p.start + T(data, p).ARRIVE - 2} durationInFrames={fps} layout="none">
            <Audio src={staticFile(p.capture ? "sfx/capture.wav" : "sfx/move.wav")} volume={0.7} />
          </Sequence>
          {(p.mark || p.mate) && (
            <Sequence from={p.start + T(data, p).ARRIVE} durationInFrames={fps * 2} layout="none">
              <Audio src={staticFile("sfx/impact.wav")} volume={0.55} />
            </Sequence>
          )}
          {p.check && !p.mate && (
            <Sequence from={p.start + T(data, p).ARRIVE + 2} durationInFrames={fps} layout="none">
              <Audio src={staticFile("sfx/ding.wav")} volume={0.25} />
            </Sequence>
          )}
        </React.Fragment>
      ))}
      {data.plies.filter((p) => p.think !== undefined).flatMap((p) =>
        [0, 1, 2].map((k) => (
          <Sequence key={`tic-${p.start}-${k}`} from={p.think! + Math.round(((p.start - p.think!) / 3) * k)} durationInFrames={fps} layout="none">
            <Audio src={staticFile("sfx/ding.wav")} volume={0.35} />
          </Sequence>
        )),
      )}
      <Sequence from={data.scenes.outroStart} durationInFrames={fps} layout="none">
        <Audio src={staticFile("sfx/whoosh.wav")} volume={0.45} />
      </Sequence>
      {data.vivant?.reactions?.map((r) => (
        <React.Fragment key={`fou-${r.at}`}>
          {/* entrée du Fou : saut (« boing ») puis ses grelots à l'atterrissage, puis sa réplique avec sa voix */}
          <Sequence from={r.at} durationInFrames={fps} layout="none">
            <Audio src={staticFile("sfx/boing.wav")} volume={0.55} />
          </Sequence>
          <Sequence from={r.at + 11} durationInFrames={fps} layout="none">
            <Audio src={staticFile("sfx/grelots.wav")} volume={0.45} />
          </Sequence>
          {r.voix && (
            <Sequence from={r.voix.start} durationInFrames={r.voix.dur + 10} layout="none">
              <Audio src={staticFile(r.voix.src)} volume={1} />
            </Sequence>
          )}
        </React.Fragment>
      ))}
      {data.vivant?.reactions?.map((r) => (
        <Sequence key={`fou-sort-${r.at}`} from={r.at + (r.duree ?? FOU_DUREE) - 11} durationInFrames={fps} layout="none">
          <Audio src={staticFile("sfx/whoosh.wav")} volume={0.3} playbackRate={1.7} />
        </Sequence>
      ))}
      {data.vivant?.gros?.map((g) => (
        <Sequence key={`gros-${g.at}`} from={g.at} durationInFrames={fps} layout="none">
          <Audio src={staticFile("sfx/impact.wav")} volume={0.5} />
        </Sequence>
      ))}
      {data.vivant && (
        <Sequence from={phases(data).climax} durationInFrames={fps} layout="none">
          <Audio src={staticFile("sfx/whoosh.wav")} volume={0.35} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

// Fond sombre avec deux halos de lumière qui dérivent lentement
const Background: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(120% 80% at 50% 40%, ${C.bg2} 0%, ${C.bg} 70%)` }} />
      <div
        style={{
          position: "absolute",
          width: 900,
          height: 900,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(127,208,106,0.16) 0%, transparent 65%)",
          left: -250 + Math.sin(frame / 90) * 120,
          top: 120 + Math.cos(frame / 110) * 80,
        }}
      />
      <div
        style={{
          position: "absolute",
          width: 1000,
          height: 1000,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,255,255,0.05) 0%, transparent 65%)",
          right: -300 + Math.cos(frame / 100) * 120,
          bottom: -200 + Math.sin(frame / 120) * 90,
        }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)" }} />
    </AbsoluteFill>
  );
};

// Titre : grand au début, puis il remonte en bandeau quand le plateau arrive
const Title: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - 4, fps, config: { damping: 200 } });
  const shrink = data.short ? 1 : interpolate(frame, [data.scenes.boardStart - 24, data.scenes.boardStart], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const hookEnd = data.short ? data.voices[0].start + data.voices[0].dur : 0;
  const hide =
    interpolate(frame, [data.scenes.outroStart, data.scenes.outroStart + 15], [1, 0], clamp) *
    (data.short ? interpolate(frame, [hookEnd - 4, hookEnd + 8], [0, 1], clamp) : 1);
  const hero = data.meta.couleur === "blancs" ? "TU JOUES LES BLANCS" : "TU JOUES LES NOIRS";
  return (
    <div
      style={{
        position: "absolute",
        left: 80,
        right: 80,
        top: interpolate(shrink, [0, 1], [640, 96]),
        textAlign: "center",
        opacity: enter * hide,
        translate: `0px ${interpolate(enter, [0, 1], [60, 0])}px`,
      }}
    >
      <div style={{ display: "inline-flex", gap: 14, alignItems: "center", marginBottom: interpolate(shrink, [0, 1], [34, 14]) }}>
        <span style={{ background: C.accent, color: "#0c1a10", fontWeight: 800, fontSize: interpolate(shrink, [0, 1], [36, 26]), padding: "8px 22px", borderRadius: 999, letterSpacing: 2 }}>
          {CATEGORY[data.meta.categorie] ?? "LEÇON"}
        </span>
        <span style={{ color: C.muted, fontWeight: 600, fontSize: interpolate(shrink, [0, 1], [32, 24]), letterSpacing: 1.5 }}>{data.meta.ouverture.toUpperCase()}</span>
      </div>
      <div style={{ fontSize: interpolate(shrink, [0, 1], [118, 64]), fontWeight: 800, lineHeight: 1.05, letterSpacing: -1 }}>{data.meta.nom}</div>
      <div style={{ fontSize: interpolate(shrink, [0, 1], [54, 0]), fontWeight: 600, color: C.accent, marginTop: interpolate(shrink, [0, 1], [26, 0]), opacity: 1 - shrink }}>
        {data.meta.accroche}
      </div>
      <div style={{ fontSize: 32, fontWeight: 700, color: C.muted, marginTop: 40, letterSpacing: 3, opacity: 1 - shrink }}>{hero}</div>
    </div>
  );
};

// Plateau + petite « caméra » qui s'approche sur les moments forts
const BoardStage: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = data.scenes.boardStart;
  const appear = spring({ frame: frame - start + 30, fps, config: { damping: 200 } });
  let push = 0;
  for (const p of data.plies) {
    if (!p.mark && !p.mate) continue;
    // le zoom reste au moins jusqu'à la fin de l'arrivée, même si le coup est court
    const a = p.start + T(data, p).ARRIVE;
    const c = Math.max(a + 17, p.start + p.hold - 6);
    push = Math.max(push, interpolate(frame, [a, a + 16, c, c + 16], [0, 1, 1, 0], { ...clamp, easing: Easing.inOut(Easing.cubic) }));
  }
  const out = interpolate(frame, [data.scenes.outroStart, data.scenes.outroStart + 24], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const vie = data.vivant ? respiration(data, frame) : { scale: 1, rotate: 0, x: 0 };
  return (
    <div
      style={{
        position: "absolute",
        left: (1080 - BOARD) / 2 + vie.x,
        top: BOARD_TOP,
        rotate: `${vie.rotate}deg`,
        opacity: appear * interpolate(out, [0, 1], [1, 0.18]),
        scale: String(interpolate(appear, [0, 1], [0.92, 1]) * (1 + push * 0.045) * interpolate(out, [0, 1], [1, 0.9]) * vie.scale),
        filter: out > 0 ? `blur(${out * 10}px)` : undefined,
      }}
    >
      <Board data={data} size={BOARD} />
    </div>
  );
};

// Pause avant le coup gagnant : « À toi ! Trouve le coup » avec un compte à rebours
const ThinkPrompt: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = data.plies.find((x) => x.think !== undefined && frame >= x.think && frame < x.start + 4);
  if (!p || p.think === undefined) return null;
  const f = frame - p.think;
  const total = p.start - p.think;
  const enter = spring({ frame: f, fps, config: { damping: 13, stiffness: 160 } });
  const leave = interpolate(frame, [p.start - 6, p.start + 4], [1, 0], clamp);
  const left = Math.max(1, Math.ceil(((total - f) / total) * 3));
  const tick = ((total - f) / total) * 3;
  const beat = spring({ frame: Math.round((1 - (tick % 1)) * (total / 3)), fps, config: { damping: 10, stiffness: 200 } });
  return (
    <div style={{ position: "absolute", top: 1474, left: 60, right: 60, display: "flex", justifyContent: "center", opacity: enter * leave, zIndex: 20 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 30,
          background: C.me,
          color: "#0c1a10",
          borderRadius: 36,
          padding: "22px 40px",
          scale: String(interpolate(enter, [0, 1], [0.6, 1])),
          boxShadow: "0 20px 60px rgba(127,208,106,0.35)",
        }}
      >
        <div>
          <div style={{ fontSize: 60, fontWeight: 800, lineHeight: 1 }}>À toi de jouer !</div>
          <div style={{ fontSize: 36, fontWeight: 700, marginTop: 10 }}>Trouve le coup gagnant…</div>
        </div>
        <div
          style={{
            width: 120,
            height: 120,
            borderRadius: "50%",
            background: "#0c1a10",
            color: C.me,
            fontSize: 72,
            fontWeight: 800,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            scale: String(interpolate(beat, [0, 1], [1.25, 1])),
          }}
        >
          {left}
        </div>
      </div>
    </div>
  );
};

// La pièce prise s'envole vers le bandeau du joueur qui l'a gagnée
const CaptureFly: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const flipped = data.meta.couleur === "noirs";
  const cell = BOARD / 8;
  const nodes: React.ReactNode[] = [];
  const count = { w: 0, b: 0 };
  for (const [i, p] of data.plies.entries()) {
    if (!p.captured) continue;
    const n = count[p.color]++;
    const t0 = p.start + T(data, p).ARRIVE - 3;
    const k = interpolate(frame, [t0, t0 + 22], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
    if (frame < t0 || k >= 1) continue;
    // case de la pièce prise (en passant : à côté de la case d'arrivée)
    const to = p.moves[0].to;
    const sq = p.removedSquare ?? to;
    const { x, y } = squareXY(sq, flipped);
    const ax = (1080 - BOARD) / 2 + (x + 0.5) * cell;
    const ay = BOARD_TOP + (y + 0.5) * cell;
    const mine = (p.color === "w") === (data.meta.couleur === "blancs");
    const bx = 1080 - 60 - 40 - n * 38;
    const by = mine ? 1394 + 32 : 334 + 32;
    const px = ax + (bx - ax) * k;
    const py = ay + (by - ay) * k - Math.sin(k * Math.PI) * 160;
    const size = cell * interpolate(k, [0, 1], [1, 0.4]);
    const victim = p.color === "w" ? "b" : "w";
    nodes.push(
      <Img
        key={i}
        src={staticFile(`pieces/${victim}${p.captured.toUpperCase()}.svg`)}
        style={{
          position: "absolute",
          left: px - size / 2,
          top: py - size / 2,
          width: size,
          height: size,
          rotate: `${k * 360}deg`,
          filter: `drop-shadow(0 0 ${18 * (1 - k)}px ${C.danger})`,
          zIndex: 15,
        }}
      />,
    );
  }
  return <>{nodes}</>;
};

// Pastille qui annonce le coup en mots : « Le cavalier prend la dame en e5 »
const MovePill: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  let idx = -1;
  for (const [i, p] of data.plies.entries()) if (frame >= p.start) idx = i;
  if (idx < 0 || frame >= data.scenes.outroStart) return null;
  const nextP = data.plies[idx + 1];
  if (nextP?.think !== undefined && frame >= nextP.think) return null;
  const p = data.plies[idx];
  const pop = spring({ frame: frame - p.start, fps, config: { damping: 14, stiffness: 220 } });
  const side = sideColor(data, p.color);
  const mine = side === C.me;
  const bg = p.mark === "??" ? C.danger : p.mark === "!" ? C.good : "rgba(15,31,25,0.94)";
  return (
    <div style={{ position: "absolute", top: 1474, left: 40, right: 40, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 18,
          background: bg,
          border: `3px solid ${p.mark ? "rgba(255,255,255,0.25)" : side}`,
          borderRadius: 999,
          padding: "8px 34px 8px 12px",
          scale: String(interpolate(pop, [0, 1], [0.7, 1])),
          opacity: pop,
          boxShadow: "0 14px 40px rgba(0,0,0,0.45)",
        }}
      >
        <div style={{ width: 66, height: 66, borderRadius: "50%", background: p.color === "w" ? "#ffffff" : "#264536", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Img src={staticFile(`pieces/${p.color}${p.piece.toUpperCase()}.svg`)} style={{ width: 56, height: 56 }} />
        </div>
        <div>
          <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: 2, color: p.mark ? "#fff" : side }}>
            {mine ? "TOI" : "ADVERSAIRE"} · {p.label}
          </div>
          <div style={{ fontSize: 42, fontWeight: 800, lineHeight: 1.1 }}>
            {p.desc}
            {p.mate ? " — mat !" : p.check ? " — échec !" : ""}
          </div>
        </div>
      </div>
    </div>
  );
};

// Bandeaux des deux joueurs (comme sur un site d'échecs) : qui joue, et les pièces prises
const PlayerBar: React.FC<{ data: LessonVideoData; color: "w" | "b"; top: number }> = ({ data, color, top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const appear = spring({ frame: frame - data.scenes.boardStart + 10, fps, config: { damping: 200 } });
  const out = interpolate(frame, [data.scenes.outroStart, data.scenes.outroStart + 15], [1, 0], clamp);
  let idx = -1;
  for (const [i, p] of data.plies.entries()) if (frame >= p.start) idx = i;
  const active = idx >= 0 && data.plies[idx].color === color && frame < data.plies[idx].start + T(data, data.plies[idx]).ARRIVE + 10;
  const taken = data.plies.filter((p, i) => i <= idx && p.color === color && p.captured && frame >= p.start + T(data, p).ARRIVE + 19).map((p) => p.captured!);
  const side = sideColor(data, color);
  const mine = side === C.me;
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: 20,
        right: 20,
        height: 64,
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: "0 22px",
        borderRadius: 18,
        background: active ? `${side}26` : "rgba(255,255,255,0.04)",
        border: `2px solid ${active ? side : "rgba(255,255,255,0.06)"}`,
        opacity: appear * out,
      }}
    >
      <div style={{ width: 30, height: 30, borderRadius: "50%", background: color === "w" ? "#f3f4f6" : "#1b3328", border: "3px solid rgba(255,255,255,0.4)" }} />
      <div style={{ fontSize: 30, fontWeight: 800, color: side }}>{mine ? "TOI" : "ADVERSAIRE"}</div>
      <div style={{ fontSize: 26, fontWeight: 600, color: C.muted }}>{color === "w" ? "Blancs" : "Noirs"}</div>
      <div style={{ flex: 1, display: "flex", justifyContent: "flex-end", alignItems: "center" }}>
        {taken.map((t, i) => (
          <Img key={i} src={staticFile(`pieces/${color === "w" ? "b" : "w"}${t.toUpperCase()}.svg`)} style={{ width: 46, height: 46, marginLeft: -8 }} />
        ))}
        {active && <div style={{ marginLeft: 16, fontSize: 24, fontWeight: 800, color: "#1b3328", background: side, borderRadius: 999, padding: "4px 14px" }}>JOUE</div>}
      </div>
    </div>
  );
};

// Sous-titres : chaque mot s'allume au moment exact où Rémy le prononce.
// Fluides : 2 lignes max, boîte fixe (rien ne bouge), fondu croisé entre les « pages »,
// mots qui s'éclairent en douceur (pas de saut de couleur ni de taille).
const CAP_TOP = 1580;
const CAP_SIZE = 58;
const CAP_LINE = 1.3;
const CAP_CHARS = 48; // ≈ 2 lignes de 24 caractères à 58 px sur 920 px
const FADE = 5;
const Captions: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const end = (x: (typeof data.voices)[number]) => x.start + (x.words?.length ? x.words[x.words.length - 1].e + 12 : x.dur);
  const v = data.voices.find((x) => frame >= x.start - FADE && frame < end(x) + FADE + 1);
  if (!v) return null;
  // vidéo vivante : pendant l'intro, l'enjeu est déjà écrit en gros
  if (data.vivant?.introFin && frame < data.vivant.introFin + 6) return null;
  // pendant « À toi de jouer », la carte suffit : pas de sous-titres par-dessus
  if (data.plies.some((p) => p.think !== undefined && frame >= p.think && frame < p.start)) return null;
  // minutage des mots : exact s'il existe, sinon estimé sur la longueur
  let words = v.words;
  if (!words) {
    const list = v.text.split(/\s+/).filter(Boolean);
    const total = list.reduce((s, w) => s + w.length + 1, 0);
    let acc = 0;
    words = list.map((w) => {
      const s = (acc / total) * v.dur;
      acc += w.length + 1;
      return { w, s, e: (acc / total) * v.dur };
    });
  }
  // « pages » de 2 lignes max : coupées à la ponctuation ou avant de dépasser CAP_CHARS
  const pages: number[][] = [];
  let cur: number[] = [];
  let len = 0;
  words.forEach((w, i) => {
    if (cur.length && len + w.w.length > CAP_CHARS) { pages.push(cur); cur = []; len = 0; }
    cur.push(i);
    len += w.w.length + 1;
    if (/[.!?…]$/.test(w.w) && len > 12) { pages.push(cur); cur = []; len = 0; }
  });
  if (cur.length) pages.push(cur);
  const local = frame - v.start;
  const startOf = (i: number) => (i === 0 ? -FADE : words![pages[i][0]].s - 2);
  const stopOf = (i: number) => (i === pages.length - 1 ? end(v) - v.start : startOf(i + 1));
  // la boîte remonte un peu pendant la fin (bouton d'abonnement), en glissant, sans saut
  const top = interpolate(frame, [data.scenes.outroStart - 8, data.scenes.outroStart + 8], [CAP_TOP, CAP_TOP - 100], clamp);
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top, height: CAP_SIZE * CAP_LINE * 2 }}>
      {pages.map((pg, i) => {
        const op = interpolate(local, [startOf(i), startOf(i) + FADE], [0, 1], clamp) * interpolate(local, [stopOf(i), stopOf(i) + FADE], [1, 0], clamp);
        if (op <= 0) return null;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "center",
              alignContent: "center",
              columnGap: 14,
              fontSize: CAP_SIZE,
              fontWeight: 700,
              lineHeight: CAP_LINE,
              opacity: op,
              textShadow: "0 4px 18px rgba(0,0,0,0.6)",
            }}
          >
            {pg.map((k) => {
              const w = words![k];
              const lit = interpolate(local, [w.s - 1, w.s + 3], [0.42, 1], clamp);
              return (
                <span key={k} style={{ color: `rgba(255,255,255,${lit})` }}>
                  {w.w}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

// Gros tampon final : « ÉCHEC ET MAT », « DAME GAGNÉE »…
const FinalStamp: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const last = data.plies[data.plies.length - 1];
  const from = last.start + T(data, last).ARRIVE + 46;
  if (frame < from || frame >= data.scenes.outroStart + 10) return null;
  const s = spring({ frame: frame - from, fps, config: { damping: 10, stiffness: 140 } });
  const shake = frame - from < 10 ? Math.sin(frame * 2.3) * (10 - (frame - from)) * 1.6 : 0;
  const fade = interpolate(frame, [data.scenes.outroStart - 6, data.scenes.outroStart + 8], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", top: 1405, height: 150, pointerEvents: "none" }}>
      <div
        style={{
          fontSize: 96,
          fontWeight: 800,
          letterSpacing: 2,
          color: "#fff",
          background: data.meta.fin === "mat" ? C.danger : C.good,
          padding: "18px 48px",
          borderRadius: 28,
          rotate: "-6deg",
          scale: String(interpolate(s, [0, 1], [2.4, 1])),
          opacity: Math.min(1, s * 2) * fade,
          translate: `${shake}px 0px`,
          boxShadow: "0 30px 80px rgba(0,0,0,0.55)",
        }}
      >
        {END[data.meta.fin] ?? "GAGNÉ"}
      </div>
    </AbsoluteFill>
  );
};

// Carte de fin : à retenir + comment ne pas tomber dedans
const Outro: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = frame - data.scenes.outroStart;
  if (f < 0) return null;
  if (data.short) return <ShortOutro data={data} f={f} />;
  const card = (delay: number) => spring({ frame: f - delay, fps, config: { damping: 200 } });
  const c1 = card(8);
  const c2 = card(22);
  const c3 = card(Math.max(40, data.durationInFrames - data.scenes.outroStart - 70));
  const box: React.CSSProperties = {
    background: "rgba(15,31,25,0.94)",
    border: "2px solid rgba(255,255,255,0.08)",
    borderRadius: 32,
    padding: "34px 40px",
    marginBottom: 28,
  };
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top: 260 }}>
      <div style={{ ...box, opacity: c1, translate: `0px ${interpolate(c1, [0, 1], [80, 0])}px` }}>
        <div style={{ color: C.accent, fontWeight: 800, fontSize: 34, letterSpacing: 3, marginBottom: 14 }}>À RETENIR</div>
        <div style={{ fontSize: 46, fontWeight: 600, lineHeight: 1.3 }}>{data.meta.conclusion}</div>
      </div>
      <div style={{ ...box, opacity: c2, translate: `0px ${interpolate(c2, [0, 1], [80, 0])}px`, borderColor: "rgba(239,68,68,0.35)" }}>
        <div style={{ color: "#fca5a5", fontWeight: 800, fontSize: 34, letterSpacing: 3, marginBottom: 14 }}>POUR NE PAS TOMBER DEDANS</div>
        <div style={{ fontSize: 42, fontWeight: 500, lineHeight: 1.3, color: "#f5f5f5" }}>{data.meta.defense}</div>
      </div>
      <div style={{ textAlign: "center", marginTop: 30, opacity: c3, scale: String(interpolate(c3, [0, 1], [0.8, 1])) }}>
        <span style={{ background: C.accent, color: "#0c1a10", fontWeight: 800, fontSize: 48, padding: "18px 44px", borderRadius: 999 }}>♟ À toi de le rejouer</span>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 14, color: C.text, fontSize: 40, fontWeight: 800, marginTop: 40 }}>
          <Img src={staticFile("brand/mark.svg")} style={{ width: 64, height: 64 }} />
          Fou du Roi
        </div>
      </div>
    </div>
  );
};

// Barre de progression fine en haut
const ProgressBar: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ position: "absolute", top: 60, left: 80, right: 80, height: 8, borderRadius: 8, background: "rgba(255,255,255,0.08)" }}>
      <div style={{ height: "100%", borderRadius: 8, background: C.accent, width: `${(frame / data.durationInFrames) * 100}%` }} />
    </div>
  );
};

// Accroche géante au début des vidéos courtes : « MAT EN 4 COUPS »
const HookBanner: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const v = data.voices[0];
  const end = v.start + v.dur;
  if (frame > end + 10) return null;
  const s = spring({ frame: frame - 2, fps, config: { damping: 11, stiffness: 170 } });
  const out = interpolate(frame, [end - 4, end + 8], [1, 0], clamp);
  return (
    <div style={{ position: "absolute", top: 84, left: 40, right: 40, textAlign: "center", opacity: out, zIndex: 30 }}>
      <div style={{ color: C.muted, fontSize: 34, fontWeight: 700, letterSpacing: 3, marginBottom: 6 }}>{data.meta.nom.toUpperCase()}</div>
      <div
        style={{
          display: "inline-block",
          background: C.accent,
          color: "#0c1a10",
          fontSize: data.meta.accroche.length > 22 ? 58 : 74,
          fontWeight: 800,
          lineHeight: 1.05,
          padding: "14px 34px",
          borderRadius: 26,
          rotate: "-2deg",
          scale: String(interpolate(s, [0, 1], [0.5, 1])),
          boxShadow: "0 20px 60px rgba(127,208,106,0.35)",
        }}
      >
        {data.meta.accroche}
      </div>
    </div>
  );
};

// Fin des vidéos courtes : la marque et où trouver la leçon complète
const ShortOutro: React.FC<{ data: LessonVideoData; f: number }> = ({ f }) => {
  const { fps } = useVideoConfig();
  const a = spring({ frame: f - 4, fps, config: { damping: 12, stiffness: 150 } });
  const b = spring({ frame: f - 16, fps, config: { damping: 200 } });
  const c = spring({ frame: f - 28, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 34, paddingBottom: 260 }}>
      <Img src={staticFile("brand/mark.svg")} style={{ width: 300, height: 300, scale: String(a), rotate: `${interpolate(a, [0, 1], [-20, 0])}deg` }} />
      <div style={{ fontSize: 110, fontWeight: 800, letterSpacing: -2, opacity: a }}>Fou du Roi</div>
      <div style={{ textAlign: "center", opacity: b, translate: `0px ${interpolate(b, [0, 1], [40, 0])}px` }}>
        <div style={{ fontSize: 46, fontWeight: 700, color: C.accent }}>La leçon complète + version lente ×0,5</div>
        <div style={{ fontSize: 46, fontWeight: 700, marginTop: 12 }}>👉 lien en bio</div>
      </div>
      <div style={{ fontSize: 40, fontWeight: 700, color: C.muted, opacity: c }}>@fouduroi.echecs</div>
    </AbsoluteFill>
  );
};

// Petit logo + pseudo en bas de chaque vidéo
const Watermark: React.FC = () => (
  <div style={{ position: "absolute", bottom: 46, left: 0, right: 0, display: "flex", justifyContent: "center", alignItems: "center", gap: 12, opacity: 0.75 }}>
    <Img src={staticFile("brand/mark.svg")} style={{ width: 44, height: 44 }} />
    <span style={{ fontSize: 30, fontWeight: 700, color: C.muted }}>@fouduroi.echecs</span>
  </div>
);
