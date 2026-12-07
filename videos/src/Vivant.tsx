// « Vidéos vivantes » : début lent avec l'enjeu en gros, un décor par phase, le Fou qui DÉBARQUE, mouvement continu, et 15 fins différentes. Actif quand data.vivant existe.
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { T } from "./Board";
import { C, LessonVideoData } from "./types";
import FINS from "./fins.json";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const GOLD = "#e0b15a";
const DARK = "#0c1a10";

// Les moments clés de la vidéo (en images)
export function phases(data: LessonVideoData) {
  const err = data.plies.find((p) => p.mark === "??");
  const ei = err ? data.plies.indexOf(err) : -1;
  const mate = data.plies.find((p) => p.mate) ?? data.plies[data.plies.length - 1];
  const think = data.plies.find((p) => p.think !== undefined);
  const first = data.plies[0]?.start ?? data.scenes.boardStart;
  return {
    board: data.scenes.boardStart,
    intro: data.vivant?.introFin ?? first,
    // le piège commence au coup qui le tend (juste avant l'erreur)
    piege: data.vivant?.piege ?? (ei > 0 ? data.plies[ei - 1].start : err ? err.start : Math.round((first + data.scenes.outroStart) / 2)),
    climax: err ? err.start : Math.round((data.scenes.boardStart + data.scenes.outroStart) / 2),
    atoi: think ? [think.think!, think.start] as const : null,
    mate: mate.start + T(data, mate).ARRIVE,
    outro: data.scenes.outroStart,
  };
}

// Fond : un décor bien différent par phase (accroche, explication, piège, « À toi », mat, fin), toujours vert club et or
const X = 12; // fondu entre deux phases (images)
export const PhaseBackground: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const ph = phases(data);
  const on = (a: number, b: number) => interpolate(frame, [a - X, a, b, b + X], [0, 1, 1, 0], clamp);
  const fin = data.durationInFrames + 99;
  const atoi = ph.atoi ? on(ph.atoi[0], ph.atoi[1]) : 0;
  const L = {
    intro: on(-X, ph.intro),
    expl: on(ph.intro, ph.piege),
    piege: on(ph.piege, ph.mate) * (1 - atoi),
    atoi,
    mat: on(ph.mate, ph.outro),
    fin: on(ph.outro, fin),
  };
  const turn = frame * 0.25;
  const rays = (color: string, alpha: string) =>
    `repeating-conic-gradient(from ${turn}deg at 50% 45%, ${color}${alpha} 0deg 9deg, transparent 9deg 24deg)`;
  return (
    <AbsoluteFill style={{ background: DARK }}>
      {/* 1. accroche : projecteur doré + rayures diagonales qui glissent */}
      <AbsoluteFill style={{ opacity: L.intro, background: `radial-gradient(70% 45% at 50% 0%, ${GOLD}55 0%, transparent 70%), repeating-linear-gradient(135deg, #13351d 0 70px, #0f2b17 70px 140px)`, backgroundPosition: `0 0, ${frame * 1.5}px 0` }} />
      {/* 2. explication : tapis de club vert, grand damier très léger */}
      <AbsoluteFill style={{ opacity: L.expl, background: `radial-gradient(110% 80% at 50% 45%, #22603a 0%, #0f2a18 75%)` }}>
        <AbsoluteFill style={{ opacity: 0.07, backgroundImage: "conic-gradient(#fff 25%, transparent 0 50%, #fff 0 75%, transparent 0)", backgroundSize: "270px 270px" }} />
      </AbsoluteFill>
      {/* 3. piège : nuit verte, rayons dorés qui tournent, bords qui pulsent */}
      <AbsoluteFill style={{ opacity: L.piege, background: `radial-gradient(80% 60% at 50% 45%, #10301a 0%, #050c07 80%)` }}>
        <AbsoluteFill style={{ background: rays(GOLD, "22") }} />
        <AbsoluteFill style={{ boxShadow: `inset 0 0 ${160 + Math.sin(frame / 6) * 60}px ${GOLD}66` }} />
      </AbsoluteFill>
      {/* 4. À toi de jouer : vert vif et or en diagonale, anneaux qui battent */}
      <AbsoluteFill style={{ opacity: L.atoi, background: `linear-gradient(160deg, ${GOLD} 0%, #2d6b3a 45%, #143a20 100%)` }}>
        <AbsoluteFill style={{ background: `repeating-radial-gradient(circle at 50% 45%, transparent 0 ${60 + (frame % 30) * 2}px, #ffffff14 ${60 + (frame % 30) * 2}px ${70 + (frame % 30) * 2}px)` }} />
      </AbsoluteFill>
      {/* 5. mat : explosion d'or */}
      <AbsoluteFill style={{ opacity: L.mat, background: `radial-gradient(60% 45% at 50% 45%, ${GOLD} 0%, #8a5a12 45%, #1c1405 100%)` }}>
        <AbsoluteFill style={{ background: rays("#fff2c4", "40") }} />
      </AbsoluteFill>
      {/* 6. fin : bandeau or en biais sur vert club */}
      <AbsoluteFill style={{ opacity: L.fin, background: `linear-gradient(170deg, #1d4d2b 0 38%, ${GOLD} 38% 41%, #0f2a18 41% 100%)` }} />
      {/* paillettes qui montent : il y a toujours quelque chose qui bouge */}
      {Array.from({ length: 18 }, (_, i) => {
        const y = ((frame * (0.6 + (i % 5) * 0.25) + i * 137) % 2100) - 100;
        return (
          <div key={i} style={{ position: "absolute", left: (i * 211) % 1080, bottom: y, width: 6 + (i % 3) * 4, height: 6 + (i % 3) * 4, borderRadius: "50%",
            background: i % 2 ? GOLD : C.accent, opacity: 0.2 + 0.3 * (L.mat + L.piege) * (i % 2) }} />
        );
      })}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 60%, rgba(0,0,0,0.5) 100%)" }} />
    </AbsoluteFill>
  );
};

// Le plateau « respire » doucement (jamais 3 s sans mouvement) et tremble à l'erreur
export function respiration(data: LessonVideoData, frame: number) {
  const ph = phases(data);
  const shake = frame >= ph.climax && frame < ph.climax + 14 ? Math.sin(frame * 2.2) * (14 - (frame - ph.climax)) * 0.6 : 0;
  return { scale: 1 + Math.sin(frame / 38) * 0.012, rotate: Math.sin(frame / 53) * 0.35 + shake * 0.08, x: shake };
}

// Début lent : la position reste immobile, le titre en très gros en haut, l'enjeu en gros en bas
// (compréhensible sans le son), au rythme de la voix. Le 1er coup ne part qu'à introFin.
export const Intro: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const v = data.vivant!;
  const fin = v.introFin ?? 45;
  if (frame > fin + 14) return null;
  const out = interpolate(frame, [fin - 4, fin + 10], [1, 0], clamp);
  const vs = v.voixIntro?.start ?? 12;
  const vd = v.voixIntro?.dur ?? fin - 20;
  // Le Fou ouvre la vidéo en haut : le titre du piège et l'enjeu passent sous l'échiquier, tous visibles dès 1 s
  // (on comprend le piège sans le son pendant que le Fou parle). Sinon : au rythme de la voix d'Hugo.
  const fouDabord = (v.reactions ?? []).some((r) => r.accroche);
  const titre = v.titre ?? data.meta.nom;
  const lines = fouDabord ? [titre, ...(v.enjeu ?? [])] : v.enjeu ?? [];
  const at = (i: number) => (fouDabord ? 3 + i * 7 : i === 0 ? Math.min(vs, 20) : vs + Math.round(vd * [0, 0.38, 0.62][Math.min(i, 2)]));
  return (
    <div style={{ position: "absolute", left: 30, right: 30, top: fouDabord ? 1450 : 1476, textAlign: "center", opacity: out, zIndex: 30 }}>
      {lines.map((l, i) => {
        if (fouDabord && i === 0) {
          const s0 = spring({ frame: frame - at(0), fps, config: { damping: 12, stiffness: 180 } });
          return (
            <div key={i} style={{ opacity: Math.min(1, s0 * 1.5), scale: String(interpolate(s0, [0, 1], [1.5, 1])), marginBottom: 4 }}>
              <span style={{ fontSize: 82, fontWeight: 800, lineHeight: 1, letterSpacing: -1, color: GOLD, textShadow: "0 6px 26px rgba(0,0,0,0.7)" }}>{l}</span>
            </div>
          );
        }
        const s = spring({ frame: frame - at(i), fps, config: { damping: i === lines.length - 1 ? 8 : 14, stiffness: 170 } });
        const last = i === lines.length - 1;
        return (
          <div key={i} style={{ opacity: Math.min(1, s * 1.5), scale: String(interpolate(s, [0, 1], [last ? 2.2 : 0.8, 1])), translate: `0px ${interpolate(s, [0, 1], [30, 0])}px`, marginTop: i ? 6 : 0 }}>
            {last ? (
              <span style={{ display: "inline-block", marginTop: 10, background: C.danger, color: "#fff", fontSize: 96, fontWeight: 800, padding: "8px 34px", borderRadius: 24, rotate: "-2deg", boxShadow: "0 20px 60px rgba(0,0,0,0.5)" }}>{l}</span>
            ) : (
              <span style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.1, textShadow: "0 4px 20px rgba(0,0,0,0.7)" }}>{l}</span>
            )}
          </div>
        );
      })}
    </div>
  );
};

// Bandeau titre : énorme pendant l'intro, puis petit en haut. Il s'efface sous les gros textes.
export const TitreBande: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const v = data.vivant!;
  const fin = v.introFin ?? 45;
  // si le Fou ouvre la vidéo, il a la bande du haut pour lui : le titre arrive juste après sa réplique
  const a0 = (v.reactions ?? []).find((r) => r.accroche);
  // après une accroche de 6 s, le Fou fait le lien dans la bande du haut puis sort (≈ 1,6 s) : le titre arrive ensuite
  const enter = spring({ frame: frame - (data.accroche ? 40 : a0 ? a0.at + (a0.duree ?? FOU_DUREE) - 8 : 3), fps, config: { damping: 10, stiffness: 160 } });
  const shrink = interpolate(frame, [fin, fin + 18], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const gros = (v.gros ?? []).some((g) => frame >= g.at - 4 && frame < g.fin + 6);
  const hide = interpolate(frame, [data.scenes.outroStart, data.scenes.outroStart + 12], [1, 0], clamp) * (gros ? 0 : 1)
    // pas à pas : après l'accroche, le haut de l'écran sert au nom du coup en gros
    * (data.pas ? interpolate(frame, [fin, fin + 10], [1, 0], clamp) : 1);
  return (
    <div style={{ position: "absolute", left: 30, right: 30, top: interpolate(shrink, [0, 1], [92, 96]), textAlign: "center", opacity: Math.min(1, enter * 1.4) * hide, zIndex: 20 }}>
      <div style={{ display: "inline-block", fontSize: 30, fontWeight: 800, letterSpacing: 3, color: DARK, background: GOLD, padding: "6px 20px", borderRadius: 999, marginBottom: 10 }}>
        {data.meta.categorie === "piege" ? "PIÈGE" : "LEÇON"} · {data.meta.ouverture.toUpperCase()}
      </div>
      <div style={{ fontSize: interpolate(shrink, [0, 1], [104, 64]), fontWeight: 800, lineHeight: 1, letterSpacing: -1, scale: String(interpolate(enter, [0, 1], [1.6, 1])), textShadow: "0 6px 30px rgba(0,0,0,0.6)" }}>
        {v.titre ?? data.meta.nom}
      </div>
    </div>
  );
};

// Gros textes sur les moments forts : « PIÈGE ! », « LA DAME EST EMPOISONNÉE »
export const GrosTexte: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const g = (data.vivant!.gros ?? []).find((x) => frame >= x.at && frame < x.fin + 8);
  if (!g) return null;
  const s = spring({ frame: frame - g.at, fps, config: { damping: 8, stiffness: 220 } });
  const out = interpolate(frame, [g.fin - 2, g.fin + 8], [1, 0], clamp);
  const shake = frame - g.at < 10 ? Math.sin(frame * 3) * (10 - (frame - g.at)) * 1.5 : 0;
  const court = g.texte.length <= 12;
  return (
    <div style={{ position: "absolute", left: 24, right: 24, top: court ? 70 : 64, height: 200, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 32, opacity: out }}>
      <div style={{ background: court ? C.danger : GOLD, color: court ? "#fff" : DARK, fontSize: court ? 130 : 76, fontWeight: 800, lineHeight: 1.02, textAlign: "center", padding: court ? "4px 44px" : "14px 30px", borderRadius: 30,
        rotate: `${court ? -4 : -2}deg`, scale: String(interpolate(s, [0, 1], [2.4, 1])), translate: `${shake}px 0px`, boxShadow: "0 24px 70px rgba(0,0,0,0.6)" }}>
        {g.texte}
      </div>
    </div>
  );
};

// Le Fou (code Pico) DÉBARQUE dans la bande vide en haut (au-dessus de l'échiquier) : il ne cache jamais le
// plateau ni les sous-titres. Il saute depuis le bas de la bande (toute sa hauteur), dit sa réplique avec sa
// voix dans une bulle, puis redescend. Dessins : public/fou/<expression>.svg (marque/lutins/gen.mjs).
export const FOU_DUREE = 72;
const ZONE = 256; // hauteur de la bande libre au-dessus du bandeau du joueur (qui commence à 264)
const PICO = 332; // l'image fait 332 px : le personnage (chapeau → chaussures) occupe la bande, de 5 à 254 px
export const FouDebarque: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const list = data.vivant!.reactions ?? [];
  const k = list.findIndex((x) => frame >= x.at && frame < x.at + (x.duree ?? FOU_DUREE));
  if (k < 0) return null;
  const r = list[k];
  const D = r.duree ?? FOU_DUREE;
  const f = frame - r.at;
  const gauche = (r.cote ?? (k % 2 ? "d" : "g")) === "g";
  // saut : il jaillit du bas de la bande, dépasse un peu, retombe (écrasé à l'atterrissage), repart en bas
  const saut = spring({ frame: f, fps, config: { damping: 9, stiffness: 170, mass: 0.8 } });
  const sortie = interpolate(f, [D - 12, D], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) });
  const y = (1 - saut) * 300 + sortie * 320;
  const ecrase = interpolate(f, [9, 13, 17, 22], [1, 0.86, 1.06, 1], clamp);
  const parle = r.voix && frame >= r.voix.start && frame < r.voix.start + r.voix.dur ? Math.sin((frame - r.voix.start) / 2.2) : 0;
  const bulle = spring({ frame: f - 12, fps, config: { damping: 9, stiffness: 200 } }) * (1 - sortie);
  const side: React.CSSProperties = gauche ? { left: 10 } : { right: 10 };
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: ZONE, overflow: "hidden", zIndex: 45 }}>
      <div style={{ position: "absolute", top: -58, ...side, width: PICO, height: PICO, translate: `0px ${y}px`,
        rotate: `${(gauche ? -1 : 1) * ((1 - saut) * 16 + parle * 3)}deg`, transformOrigin: "50% 92%", scale: `${gauche ? 1 : -1} ${ecrase}` }}>
        <Img src={staticFile(`fou/${r.tete ?? "moqueur"}.svg`)} style={{ width: PICO, height: PICO }} />
      </div>
      <div style={{ position: "absolute", top: 50, ...(gauche ? { left: 312 } : { right: 312 }), maxWidth: 640, boxSizing: "border-box", background: "#fff", color: DARK, fontSize: r.texte.length > 24 ? 44 : 56, fontWeight: 800, lineHeight: 1.05,
        padding: r.texte.length > 24 ? "16px 28px" : "18px 32px", borderRadius: 40, [gauche ? "borderBottomLeftRadius" : "borderBottomRightRadius"]: 6, border: `6px solid ${GOLD}`,
        scale: String(Math.min(bulle, 1.05)), transformOrigin: gauche ? "left bottom" : "right bottom", boxShadow: "0 14px 36px rgba(0,0,0,0.5)" }}>
        {r.texte}
      </div>
    </div>
  );
};


// La fin (à la place de « À retenir ») : 5 mises en scène × 3 titres = 15 fins
export const Fin: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = frame - data.scenes.outroStart;
  if (f < 0) return null;
  const fin = FINS.fins.find((x) => x.id === data.vivant!.fin) ?? FINS.fins[0];
  const a = spring({ frame: f - 4, fps, config: { damping: 11, stiffness: 160 } });
  const b = spring({ frame: f - 18, fps, config: { damping: 200 } });
  const c = spring({ frame: f - 34, fps, config: { damping: 200 } });
  const pulse = 1 + Math.sin(f / 9) * 0.02;
  const titre = (
    <div style={{ display: "inline-block", background: fin.mise === "quiz" ? C.danger : GOLD, color: fin.mise === "quiz" ? "#fff" : DARK, fontSize: 64, fontWeight: 800, letterSpacing: 2, padding: "14px 34px", borderRadius: 22,
      rotate: `${interpolate(a, [0, 1], [-12, -2])}deg`, scale: String(interpolate(a, [0, 1], [2, 1]) * pulse) }}>
      {fin.titre}
    </div>
  );
  const texte = (t: string, d: number, size = 52) => (
    <div style={{ fontSize: size, fontWeight: 700, lineHeight: 1.3, marginTop: 40, opacity: d, translate: `0px ${interpolate(d, [0, 1], [60, 0])}px` }}>{t}</div>
  );
  const marque = (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 16, fontSize: 44, fontWeight: 800, marginTop: 70, opacity: c }}>
      <Img src={staticFile("brand/mark.svg")} style={{ width: 76, height: 76, rotate: `${Math.sin(f / 10) * 8}deg` }} /> Fou du Roi
    </div>
  );
  const corps =
    fin.mise === "etapes" ? (
      <div style={{ marginTop: 40, textAlign: "left", display: "inline-block" }}>
        {(data.vivant!.etapes ?? ["Prépare le piège", "Attends l'erreur", "Frappe !"]).map((e, i) => {
          const d = spring({ frame: f - 16 - i * 14, fps, config: { damping: 12 } });
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 54, fontWeight: 700, margin: "18px 0", opacity: d, translate: `${interpolate(d, [0, 1], [-120, 0])}px 0px` }}>
              <span style={{ width: 84, height: 84, borderRadius: "50%", background: C.accent, color: DARK, display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}>{i + 1}</span>
              {e}
            </div>
          );
        })}
      </div>
    ) : fin.mise === "tampon" ? (
      <>
        <div style={{ marginTop: 50, fontSize: 200, color: C.accent, scale: String(interpolate(spring({ frame: f - 10, fps, config: { damping: 7, stiffness: 220 } }), [0, 1], [3, 1])) }}>✓</div>
        {texte(data.meta.conclusion, b, 48)}
      </>
    ) : fin.mise === "fou" ? (
      <div style={{ display: "flex", alignItems: "flex-end", gap: 20, marginTop: 50, textAlign: "left" }}>
        <Img src={staticFile("fou/fier.svg")} style={{ width: 200, height: 200, flex: "none", rotate: `${Math.sin(f / 8) * 6}deg` }} />
        <div style={{ background: "rgba(15,31,25,0.94)", border: `3px solid ${GOLD}`, borderRadius: 34, borderBottomLeftRadius: 6, padding: "30px 34px", fontSize: 48, fontWeight: 700, lineHeight: 1.3, opacity: b, scale: String(b), transformOrigin: "left bottom" }}>
          {data.meta.conclusion}
        </div>
      </div>
    ) : fin.mise === "quiz" ? (
      <>
        {texte(data.vivant!.question ?? `Avec ${data.meta.couleur === "blancs" ? "les noirs" : "les blancs"}, tu fais quoi ?`, b, 58)}
        <div style={{ marginTop: 40, fontSize: 44, color: C.muted, opacity: c }}>Réponse en commentaire 👇</div>
      </>
    ) : (
      <>
        {texte(data.vivant!.defi ?? "Tends ce piège dans ta prochaine partie.", b, 58)}
        {texte(data.meta.defense, c, 40)}
      </>
    );
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 300, textAlign: "center", zIndex: 20 }}>
      {titre}
      {corps}
      {marque}
    </div>
  );
};

// Pas à pas : le nom du coup en gros en haut (« 1. e4 »), le temps du coup. S'efface sous les gros textes et le Fou.
export const GrosCoup: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  let idx = -1;
  for (const [i, p] of data.plies.entries()) if (frame >= p.start) idx = i;
  if (idx < 0 || frame >= data.scenes.outroStart) return null;
  const p = data.plies[idx];
  const occupe = (data.vivant!.gros ?? []).some((g) => frame >= g.at - 4 && frame < g.fin + 6) || (data.vivant!.reactions ?? []).some((r) => frame >= r.at - 4 && frame < r.at + (r.duree ?? FOU_DUREE) + 4);
  const s = spring({ frame: frame - p.start, fps, config: { damping: 12, stiffness: 200 } });
  const out = interpolate(frame, [p.start + p.hold - 6, p.start + p.hold], [1, 0], clamp) * (occupe ? 0 : 1);
  const blanc = p.color === "w";
  return (
    <div style={{ position: "absolute", left: 30, right: 30, top: 58, height: 190, display: "flex", alignItems: "center", justifyContent: "center", gap: 26, zIndex: 25, opacity: Math.min(1, s * 1.4) * out }}>
      <span style={{ fontSize: 34, fontWeight: 800, letterSpacing: 3, padding: "8px 20px", borderRadius: 999, background: blanc ? "#f3efe6" : "#1b3328", color: blanc ? DARK : "#f3efe6", border: `3px solid ${GOLD}` }}>
        {blanc ? "BLANCS" : "NOIRS"}
      </span>
      <span style={{ fontSize: 132, fontWeight: 800, lineHeight: 1, letterSpacing: -2, color: p.mark === "??" ? C.danger : p.mark === "!" || p.mate ? GOLD : C.text,
        scale: String(interpolate(s, [0, 1], [1.5, 1])), textShadow: "0 8px 30px rgba(0,0,0,0.6)" }}>
        {p.label}
      </span>
    </div>
  );
};
