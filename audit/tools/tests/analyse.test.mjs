// « Le Fou analyse tes parties » : calculs purs (client/src/analyse/calcul.js), sans navigateur ni Stockfish.
import { test } from "node:test"
import assert from "node:assert/strict"
import { positions, coupsDuJoueur, classe, rapport, DETECTEURS, notesDepuisLichess, positionsANoter } from "../../../client/src/analyse/calcul.js"

// 1.e4 e5 2.Dh5 Cc6 3.Fc4 Cf6?? 4.Dxf7# — le joueur a les noirs
const berger = { id: "t1", site: "lichess", couleur: "b", resultat: "perdu", ouverture: "Partie du pion roi", coups: ["e4", "e5", "Qh5", "Nc6", "Bc4", "Nf6", "Qxf7#"] }
const notes = [{ cp: 20 }, { cp: 30 }, { cp: 30 }, { cp: 0, best: "g7g6" }, { cp: 50 }, { cp: 40, best: "d8e7" }, { mate: 1, best: "h5f7" }, { cp: 1000, mate: 1 }]

test("A · seuils de classement des coups", () => {
  assert.equal(classe(20), "bon")
  assert.equal(classe(60), "imprecision")
  assert.equal(classe(150), "erreur")
  assert.equal(classe(400), "gaffe")
})

test("A · coups du joueur : la gaffe Cf6 est repérée, avec le bon coup", () => {
  const coups = coupsDuJoueur(berger, positions(berger), notes)
  assert.equal(coups.length, 3)
  const cf6 = coups.find((c) => c.san === "Nf6")
  assert.equal(cf6.classe, "gaffe")
  assert.equal(cf6.best, "d8e7")
  assert.equal(cf6.bestAdverse, "h5f7")
  assert.ok(cf6.precision < 20)
})

test("A · mat raté : le joueur avait mat en 1 et ne l'a pas joué", () => {
  // les blancs (le joueur) ont Dxf7# mais jouent autre chose
  const p = { id: "t2", site: "lichess", couleur: "w", resultat: "nulle", coups: ["e4", "e5", "Qh5", "Nc6", "Bc4", "Nf6", "Qe2"] }
  const n = [{ cp: 20 }, { cp: 30 }, { cp: 30 }, { cp: 0 }, { cp: 50 }, { cp: 40 }, { mate: 1, best: "h5f7" }, { cp: 30 }]
  const occ = DETECTEURS.find((d) => d.id === "matsRates").occurrences(p, coupsDuJoueur(p, positions(p), n))
  assert.equal(occ.length, 1)
  assert.equal(occ[0].bon, "h5f7")
})

test("A · rapport : résumé, précision, erreurs triées", () => {
  const r = rapport([{ partie: berger, coups: coupsDuJoueur(berger, positions(berger), notes) }])
  assert.equal(r.parties, 1)
  assert.ok(r.precision > 0 && r.precision <= 100)
  assert.equal(r.parPartie.gaffes, 1)
  assert.ok(typeof r.resume === "string" && r.resume.length > 10)
  assert.equal(r.ouvertures[0].nom, "Partie du pion roi")
})

test("A · notes Lichess : seulement les positions utiles passent par Stockfish", () => {
  const evals = [{ cp: 30 }, { cp: 30 }, { cp: 0 }, { cp: 50 }, { cp: 40 }, { mate: 1 }, { cp: 1000 }]
  const lich = notesDepuisLichess(evals, 7)
  assert.equal(lich.length, 8)
  const besoin = positionsANoter(berger, positions(berger), lich)
  // la gaffe Cf6 (position 5) et la réponse adverse (position 6)
  assert.ok(besoin.includes(5) && besoin.includes(6))
  assert.ok(besoin.length < 8)
})
