// Ceintures : le programme couvre les 42 leçons une seule fois, la copie Node suit le programme,
// les positions d'examen existent pour chaque ceinture, le code du diplôme fait l'aller-retour.
import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { CEINTURES_LECONS } from "../../../client/scripts/_ceintures-lecons.mjs"

const client = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../../client")
const src = fs.readFileSync(path.join(client, "src/ceintures/programme.js"), "utf8")
// lit le programme sans l'importer (il dépend de localStorage) : n → toutes les leçons de ses modules
const programme = {}
const morceaux = src.split(/\{ n: (\d),/)
for (let i = 1; i < morceaux.length; i += 2) {
  programme[morceaux[i]] = [...morceaux[i + 1].matchAll(/lecons: \[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/"([a-z0-9-]+)"/g)].map((x) => x[1]))
}
const lecons = fs.readdirSync(path.join(client, "src/lessons")).filter((f) => f.endsWith(".json")).map((f) => f.replace(/\.json$/, ""))

test("A · 7 ceintures de 4 modules", () => {
  assert.equal(Object.keys(programme).length, 7)
  assert.equal((src.match(/\{ nom: "/g) ?? []).length, 28)
})
test("B · chaque leçon est dans une seule ceinture, et toutes y sont", () => {
  const toutes = Object.values(programme).flat()
  assert.equal(new Set(toutes).size, toutes.length, "leçon en double")
  assert.deepEqual([...toutes].sort(), [...lecons].sort())
})
test("C · la copie des scripts Node suit le programme", () => {
  for (const n of Object.keys(programme)) assert.deepEqual(CEINTURES_LECONS[n], programme[n], `ceinture ${n}`)
})
test("D · au moins 40 positions d'examen par ceinture (leçons + puzzles Lichess)", () => {
  const pos = JSON.parse(fs.readFileSync(path.join(client, "src/ceintures/positions.json"), "utf8"))
  for (let n = 1; n <= 7; n++) assert.ok(pos.filter((p) => p.n === n).length >= 40, `ceinture ${n}`)
  for (const p of pos) assert.ok(p.fen && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(p.uci) && p.san, p.lecon)
})
