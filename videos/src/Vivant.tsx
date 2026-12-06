// « Vidéos vivantes » : accroche variée, fond qui change selon la phase, le Fou qui réagit
// dans le coin, mouvement continu, et 15 fins différentes. Actif quand data.vivant existe.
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
  const mate = data.plies.find((p) => p.mate) ?? data.plies[data.plies.length - 1];
  return {
    board: data.scenes.boardStart,
    climax: err ? err.start : Math.round((data.scenes.boardStart + data.scenes.outroStart) / 2),
    mate: mate.start + T(data, mate).ARRIVE,
    outro: data.scenes.outroStart,
  };
}

// Fond : vert à l'accroche, vert profond pendant la partie, l'or monte à l'erreur et au mat, puis la fin
export const PhaseBackground: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const ph = phases(data);
  const gold = interpolate(frame, [ph.climax - 10, ph.climax + 20, ph.mate, ph.mate + 30, ph.outro, ph.outro + 30], [0, 0.45, 0.6, 1, 1, 0.7], clamp);
  const green = interpolate(frame, [0, ph.board, ph.board + 30], [1, 1, 0.55], clamp);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(120% 80% at 50% 40%, ${C.bg2} 0%, ${C.bg} 70%)` }} />
      <AbsoluteFill style={{ opacity: green, background: "radial-gradient(90% 60% at 30% 20%, rgba(127,208,106,0.35) 0%, transparent 70%)" }} />
      <AbsoluteFill style={{ opacity: gold, background: `radial-gradient(100% 70% at 70% 75%, ${GOLD}66 0%, transparent 70%)` }} />
      {/* paillettes qui montent : il y a toujours quelque chose qui bouge */}
      {Array.from({ length: 18 }, (_, i) => {
        const y = ((frame * (0.6 + (i % 5) * 0.25) + i * 137) % 2100) - 100;
        return (
          <div key={i} style={{ position: "absolute", left: (i * 211) % 1080, bottom: y, width: 6 + (i % 3) * 4, height: 6 + (i % 3) * 4, borderRadius: "50%",
            background: i % 2 ? GOLD : C.accent, opacity: 0.18 + 0.25 * gold * (i % 2) }} />
        );
      })}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)" }} />
    </AbsoluteFill>
  );
};

// Le plateau « respire » doucement (jamais 3 s sans mouvement) et tremble à l'erreur
export function respiration(data: LessonVideoData, frame: number) {
  const ph = phases(data);
  const shake = frame >= ph.climax && frame < ph.climax + 14 ? Math.sin(frame * 2.2) * (14 - (frame - ph.climax)) * 0.6 : 0;
  return { scale: 1 + Math.sin(frame / 38) * 0.012, rotate: Math.sin(frame / 53) * 0.35 + shake * 0.08, x: shake };
}

// Accroche des 2 premières secondes : 4 styles (slam, question, stop, compte à rebours)
export const Accroche: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = data.vivant!.accroche;
  const fin = Math.max(60, a.fin ?? 66);
  if (frame > fin + 12) return null;
  const s = spring({ frame: frame - 1, fps, config: { damping: 9, stiffness: 190 } });
  const out = interpolate(frame, [fin - 6, fin + 10], [1, 0], clamp);
  const lift = interpolate(frame, [fin - 6, fin + 10], [0, -160], { ...clamp, easing: Easing.in(Easing.cubic) });
  const shake = frame < 12 ? Math.sin(frame * 3) * (12 - frame) * 1.4 : 0;
  const voile = <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 1570, background: "linear-gradient(rgba(12,26,16,0.93) 92%, transparent)", opacity: out, zIndex: 39 }} />;
  const box: React.CSSProperties = { position: "absolute", left: 50, right: 50, top: 560, textAlign: "center", opacity: out, translate: `${shake}px ${lift}px`, zIndex: 40 };
  if (a.style === "stop")
    return (
      <>{voile}<div style={box}>
        <div style={{ display: "inline-flex", width: 260, height: 260, borderRadius: 40, rotate: "45deg", background: C.danger, alignItems: "center", justifyContent: "center", scale: String(interpolate(s, [0, 1], [0.3, 1])), boxShadow: "0 30px 80px rgba(239,68,68,0.45)" }}>
          <span style={{ rotate: "-45deg", fontSize: 92, fontWeight: 800, color: "#fff" }}>STOP</span>
        </div>
        <div style={{ marginTop: 70, fontSize: 76, fontWeight: 800, lineHeight: 1.05 }}>{a.texte}</div>
      </div></>
    );
  if (a.style === "compte") {
    const n = 3 - Math.min(2, Math.floor(frame / Math.max(1, fin / 3)));
    const k = frame % Math.max(1, Math.round(fin / 3));
    const pop = spring({ frame: k, fps, config: { damping: 8, stiffness: 220 } });
    return (
      <>{voile}<div style={box}>
        <div style={{ fontSize: 340, fontWeight: 800, color: GOLD, lineHeight: 1, scale: String(interpolate(pop, [0, 1], [1.8, 1])) }}>{n}</div>
        <div style={{ fontSize: 70, fontWeight: 800, lineHeight: 1.05 }}>{a.texte}</div>
      </div></>
    );
  }
  if (a.style === "question") {
    const shown = Math.min(a.texte.length, Math.floor(frame * 1.6));
    return (
      <>{voile}<div style={box}>
        <div style={{ fontSize: 96, fontWeight: 800, lineHeight: 1.05 }}>
          {a.texte.slice(0, shown)}
          <span style={{ color: GOLD, opacity: frame % 10 < 5 ? 1 : 0 }}>|</span>
        </div>
        <div style={{ fontSize: 200, fontWeight: 800, color: C.accent, scale: String(interpolate(spring({ frame: frame - 24, fps, config: { damping: 8 } }), [0, 1], [0, 1])) }}>?</div>
      </div></>
    );
  }
  return (
    <>{voile}<div style={box}>
      <div style={{ display: "inline-block", background: C.accent, color: DARK, fontSize: 96, fontWeight: 800, lineHeight: 1.02, padding: "22px 40px", borderRadius: 32, rotate: "-3deg", scale: String(interpolate(s, [0, 1], [2.6, 1])), boxShadow: "0 30px 90px rgba(127,208,106,0.45)" }}>
        {a.texte}
      </div>
    </div></>
  );
};

// Le Fou dans le coin : il se balance tout le temps, et réagit avec une bulle aux moments clés
export const FouCoin: React.FC<{ data: LessonVideoData }> = ({ data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < data.scenes.boardStart || frame >= data.scenes.outroStart) return null;
  const r = (data.vivant!.reactions ?? []).find((x) => frame >= x.at && frame < x.at + 54);
  const hop = r ? spring({ frame: frame - r.at, fps, config: { damping: 7, stiffness: 200 } }) : 0;
  const sway = Math.sin(frame / 14) * 6;
  return (
    <div style={{ position: "absolute", right: 34, top: 150, zIndex: 35, display: "flex", alignItems: "center", gap: 14, flexDirection: "row-reverse" }}>
      <Img src={staticFile("brand/mark.svg")} style={{ width: 120, height: 120, rotate: `${sway + (r ? interpolate(hop, [0, 1], [-25, 0]) : 0)}deg`, scale: String(r ? interpolate(hop, [0, 1], [1.5, 1.1]) : 1) }} />
      {r && (
        <div style={{ background: GOLD, color: DARK, fontSize: 46, fontWeight: 800, padding: "16px 26px", borderRadius: 30, borderBottomRightRadius: 6, scale: String(hop), transformOrigin: "right center", maxWidth: 700, boxShadow: "0 16px 40px rgba(0,0,0,0.45)" }}>
          {r.texte}
        </div>
      )}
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
        <Img src={staticFile("brand/mark.svg")} style={{ width: 170, height: 170, flex: "none", rotate: `${Math.sin(f / 8) * 10}deg` }} />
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
