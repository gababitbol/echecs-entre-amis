// "Qxf7#" → "Dxf7#" : notation française (R roi, D dame, T tour, F fou, C cavalier)
const FR = { K: "R", Q: "D", R: "T", B: "F", N: "C" }

export function toFrench(san) {
  return san.replace(/[KQRBN]/g, (p) => FR[p])
}

// "5. Dh5" ou "5… Cf6" pour le demi-coup numéro i (0 = premier coup des blancs)
export function moveLabel(san, i) {
  const num = Math.floor(i / 2) + 1
  return i % 2 === 0 ? `${num}. ${toFrench(san)}` : `${num}… ${toFrench(san)}`
}
