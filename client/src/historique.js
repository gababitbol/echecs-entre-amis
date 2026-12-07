// Mes parties terminées (contre le Fou ou un ami), gardées sur ce téléphone : la page Jouer
// montre la dernière et le bilan victoires / nuls / défaites. 50 parties au plus.
const KEY = "mesParties"
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? [] } catch { return [] } }

// p = { id, mode: "fou" | "ami", adversaire, resultat: "victoire" | "defaite" | "nul", coups }
export function enregistrerPartie(p) {
  const l = read()
  if (l.some((x) => x.id === p.id)) return
  try { localStorage.setItem(KEY, JSON.stringify([{ ...p, date: Date.now() }, ...l].slice(0, 50))) } catch { /* plein */ }
}

export function mesParties() { return read() }

export function bilan() {
  const l = read()
  return {
    total: l.length,
    victoires: l.filter((x) => x.resultat === "victoire").length,
    nuls: l.filter((x) => x.resultat === "nul").length,
    defaites: l.filter((x) => x.resultat === "defaite").length,
    derniere: l[0] ?? null,
  }
}
