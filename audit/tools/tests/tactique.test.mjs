// Détecteurs de motifs tactiques (client/src/tactique.js), sans navigateur.
import { test } from "node:test"
import assert from "node:assert/strict"
import { motifsDuCoup } from "../../../client/src/tactique.js"

const cas = [
  ["fourchette du cavalier (roi + tour)", "r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1", "b5c7", "fourchette"],
  ["clouage du cavalier contre le roi", "4k3/3n4/8/8/8/8/8/4KB2 w - - 0 1", "f1b5", "clouage"],
  ["mat du couloir", "6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1", "a1a8", "mat-du-couloir"],
  ["attaque à la découverte = attaque double", "7k/3rq3/8/8/4N3/8/8/4RK2 w - - 0 1", "e4f6", "attaque-double"],
  ["mat (pas du couloir) : le baiser de la mort", "7k/8/6K1/8/8/8/8/Q7 w - - 0 1", "a1g7", "mat"],
]
for (const [nom, fen, uci, motif] of cas) {
  test(`T · ${nom}`, () => assert.ok(motifsDuCoup(fen, uci).includes(motif), `${uci} → ${motifsDuCoup(fen, uci)}`))
}
test("T · coup tranquille : aucun motif", () => {
  assert.deepEqual(motifsDuCoup("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", "e2e4"), [])
  assert.deepEqual(motifsDuCoup("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", "g1f3"), [])
})
test("T · une pièce protégée et moins chère n'est pas une cible", () => {
  // le cavalier c7 « attaque » un pion et un fou protégé par ce pion : ce n'est pas une fourchette
  assert.ok(!motifsDuCoup("8/k7/4p3/1N1b4/8/8/8/4K3 w - - 0 1", "b5c7").includes("fourchette"))
})
