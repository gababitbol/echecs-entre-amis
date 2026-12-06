// Le Fou en personnage : un bouffon vert et or, dessiné en SVG (net à toute taille).
// 3 expressions : moqueur, choque, mdr. Il bouge tout le temps (grelots, clignement, rebond).
import React from "react";

export type Tete = "moqueur" | "choque" | "mdr";
const GOLD = "#e0b15a";
const GOLD_D = "#b9862f";
const GREEN = "#2f7d3a";
const GREEN_D = "#1c4f24";
const SKIN = "#f3c9a0";
const INK = "#1a1a1a";

export const FouPerso: React.FC<{ tete: Tete; frame: number; size: number; flip?: boolean }> = ({ tete, frame, size, flip }) => {
  const swing = Math.sin(frame / 4) * 10; // grelots qui se balancent
  const blink = tete === "moqueur" && frame % 45 > 41;
  const rire = tete === "mdr" ? Math.abs(Math.sin(frame / 2.2)) : 0; // il se secoue de rire
  const grelot = (cx: number, cy: number, k: number) => (
    <g transform={`rotate(${swing * (k % 2 ? 1 : -1)} ${cx} ${cy - 30})`}>
      <circle cx={cx} cy={cy} r={22} fill={GOLD} stroke={GOLD_D} strokeWidth={5} />
      <circle cx={cx - 7} cy={cy - 7} r={6} fill="#fff6" />
      <path d={`M${cx - 12} ${cy + 6} h24`} stroke={GOLD_D} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
  // yeux / sourcils / bouche selon l'expression
  const yeux =
    tete === "choque" ? (
      <>
        <ellipse cx={168} cy={268} rx={26} ry={32} fill="#fff" stroke={INK} strokeWidth={5} />
        <ellipse cx={232} cy={268} rx={26} ry={32} fill="#fff" stroke={INK} strokeWidth={5} />
        <circle cx={168} cy={270} r={9} fill={INK} />
        <circle cx={232} cy={270} r={9} fill={INK} />
        <path d="M138 222 q30 -26 56 -6 M206 216 q26 -20 56 6" stroke={INK} strokeWidth={8} fill="none" strokeLinecap="round" />
      </>
    ) : tete === "mdr" ? (
      <>
        <path d="M144 270 q24 -26 48 0 M208 270 q24 -26 48 0" stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
        <path d="M140 232 q26 -14 52 -2 M208 230 q26 -12 52 2" stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" />
        {/* larmes de rire */}
        <path d={`M136 ${284 + rire * 10} q-10 22 4 26 q12 -6 -4 -26z`} fill="#7cc6ff" />
        <path d={`M264 ${284 + rire * 10} q10 22 -4 26 q-12 -6 4 -26z`} fill="#7cc6ff" />
      </>
    ) : (
      <>
        {blink ? (
          <path d="M146 272 h44 M210 272 h44" stroke={INK} strokeWidth={8} strokeLinecap="round" />
        ) : (
          <>
            <ellipse cx={168} cy={272} rx={20} ry={14} fill="#fff" stroke={INK} strokeWidth={5} />
            <ellipse cx={232} cy={272} rx={20} ry={14} fill="#fff" stroke={INK} strokeWidth={5} />
            <circle cx={176} cy={274} r={8} fill={INK} />
            <circle cx={240} cy={274} r={8} fill={INK} />
            {/* paupières mi-closes : l'air moqueur */}
            <path d="M146 266 q22 -10 44 0 M210 266 q22 -10 44 0" stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" />
          </>
        )}
        <path d="M142 236 q26 -8 50 8 M206 228 q30 -22 56 -4" stroke={INK} strokeWidth={8} fill="none" strokeLinecap="round" />
      </>
    );
  const bouche =
    tete === "choque" ? (
      <ellipse cx={200} cy={352} rx={28} ry={36} fill="#5a1515" stroke={INK} strokeWidth={6} />
    ) : tete === "mdr" ? (
      <g>
        <path d={`M142 322 q58 ${78 + rire * 14} 116 0 z`} fill="#5a1515" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d="M152 324 h96 v14 q-48 8 -96 0z" fill="#fff" />
        <ellipse cx={200} cy={372 + rire * 6} rx={24} ry={10} fill="#e66" />
      </g>
    ) : (
      <path d="M158 338 q40 30 86 -12" stroke={INK} strokeWidth={8} fill="none" strokeLinecap="round" />
    );
  // bras : levés (choqué), sur le ventre (mdr), un doigt pointé (moqueur)
  const bras =
    tete === "choque" ? (
      <>
        <path d="M110 470 L40 360" stroke={GREEN} strokeWidth={44} strokeLinecap="round" />
        <path d="M290 470 L360 360" stroke={GOLD} strokeWidth={44} strokeLinecap="round" />
        <circle cx={36} cy={348} r={30} fill={SKIN} stroke={INK} strokeWidth={5} />
        <circle cx={364} cy={348} r={30} fill={SKIN} stroke={INK} strokeWidth={5} />
      </>
    ) : tete === "mdr" ? (
      <>
        <path d="M108 470 Q80 560 170 560" stroke={GREEN} strokeWidth={44} strokeLinecap="round" fill="none" />
        <path d="M292 470 Q320 560 230 560" stroke={GOLD} strokeWidth={44} strokeLinecap="round" fill="none" />
        <circle cx={184} cy={560} r={28} fill={SKIN} stroke={INK} strokeWidth={5} />
        <circle cx={216} cy={560} r={28} fill={SKIN} stroke={INK} strokeWidth={5} />
      </>
    ) : (
      <>
        <path d="M110 470 Q70 540 110 600" stroke={GREEN} strokeWidth={44} strokeLinecap="round" fill="none" />
        <circle cx={112} cy={604} r={28} fill={SKIN} stroke={INK} strokeWidth={5} />
        <path d="M290 470 L370 420" stroke={GOLD} strokeWidth={44} strokeLinecap="round" />
        <circle cx={378} cy={414} r={28} fill={SKIN} stroke={INK} strokeWidth={5} />
        <path d="M398 404 l34 -16" stroke={SKIN} strokeWidth={18} strokeLinecap="round" />
      </>
    );
  return (
    <svg viewBox="0 0 440 760" width={size * (440 / 760)} height={size} style={{ overflow: "visible", transform: flip ? "scaleX(-1)" : undefined }}>
      <g transform={`translate(0 ${-rire * 10}) rotate(${rire * 4 - 2} 200 500)`}>
        {/* jambes collants bicolores */}
        <path d="M160 640 v90" stroke={GOLD} strokeWidth={40} strokeLinecap="round" />
        <path d="M240 640 v90" stroke={GREEN} strokeWidth={40} strokeLinecap="round" />
        <path d="M130 742 q30 -20 50 -4 q-10 18 -50 4z M220 738 q34 -16 56 6 q-24 14 -56 -6z" fill={GOLD_D} stroke={INK} strokeWidth={4} />
        {bras}
        {/* tunique en losanges vert et or */}
        <path d="M110 440 Q200 400 290 440 L310 660 Q200 690 90 660Z" fill={GREEN} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d="M200 420 L250 540 L200 660 L150 540Z" fill={GOLD} />
        <path d="M110 440 L150 540 L100 640 M290 440 L250 540 L300 640" stroke={GREEN_D} strokeWidth={6} fill="none" />
        {/* col à pointes avec grelots */}
        <path d="M110 430 L140 480 L170 432 L200 486 L230 432 L260 480 L290 430 Q200 400 110 430Z" fill={GOLD} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        {/* tête */}
        <circle cx={200} cy={290} r={118} fill={SKIN} stroke={INK} strokeWidth={6} />
        <circle cx={130} cy={318} r={18} fill="#f29a8a88" />
        <circle cx={270} cy={318} r={18} fill="#f29a8a88" />
        {yeux}
        {bouche}
        {/* chapeau de bouffon à 3 pointes */}
        <path d="M86 236 Q70 120 -6 100 Q90 70 150 150 Q170 40 200 0 Q230 40 250 150 Q310 70 406 100 Q330 120 314 236 Q200 190 86 236Z" fill={GREEN} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d="M150 150 Q170 40 200 0 Q230 40 250 150 Q220 190 200 196 Q180 190 150 150Z" fill={GOLD} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <path d="M82 222 Q200 176 318 222 L322 250 Q200 206 78 250Z" fill={GOLD_D} stroke={INK} strokeWidth={5} />
        {grelot(-6, 112, 0)}
        {grelot(200, 4, 1)}
        {grelot(406, 112, 2)}
      </g>
    </svg>
  );
};
