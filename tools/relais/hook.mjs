// Crochets Claude Code pour le relais (déclarés dans ~/.claude/settings.json).
//  - PostToolUse : tant que Claude travaille (verrou « EN COURS : Claude »), le verrou est rafraîchi
//    (au plus toutes les 3 min) ; toutes les 15 min, rappel à Claude de mettre ETAT.md et RELAIS.md à jour.
//  - StopFailure : Claude a été coupé (limite atteinte, erreur) → verrou passé à Codex et Codex lancé tout de suite.
// Ne fait rien hors du dossier VS, ni si le verrou n'est pas à Claude.
import fs from "node:fs"
import os from "node:os"
import { spawn, execFileSync } from "node:child_process"

const REPO = "/Users/gabrielabitbol/VS/echecs"
const LOGS = `${os.homedir()}/.relais-fou-du-roi`
const evt = process.argv[2]
let entree = {}
try { entree = JSON.parse(fs.readFileSync(0, "utf8") || "{}") } catch {}
if (!(entree.cwd ?? process.cwd()).startsWith("/Users/gabrielabitbol/VS")) process.exit(0)
const verrou = (...a) => execFileSync("node", [`${REPO}/tools/relais/verrou.mjs`, ...a], { encoding: "utf8" })
let etat
try { etat = JSON.parse(verrou("etat")) } catch { process.exit(0) }
if (etat.libre || etat.tenu !== "Claude") process.exit(0)
fs.mkdirSync(LOGS, { recursive: true })
const log = (m) => fs.appendFileSync(`${LOGS}/hook.log`, `${new Date().toISOString()} ${evt} ${m}\n`)

if (evt === "StopFailure") {
  verrou("liberer", "Claude", "Codex")
  log(`Claude coupé (${entree.error ?? entree.reason ?? "erreur"}) → Codex lancé`)
  spawn("/bin/zsh", [`${REPO}/tools/relais/tick.sh`], { detached: true, stdio: ["ignore", fs.openSync(`${LOGS}/tick.log`, "a"), fs.openSync(`${LOGS}/tick.log`, "a")] }).unref()
  process.exit(0)
}
if (evt === "PostToolUse") {
  if (etat.ageMin >= 3) verrou("rafraichir", "Claude")
  const f = `${LOGS}/dernier-rappel`
  const dernier = fs.existsSync(f) ? Number(fs.readFileSync(f, "utf8")) : 0
  if (Date.now() - dernier > 15 * 60 * 1000) {
    fs.writeFileSync(f, String(Date.now()))
    if (dernier) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse",
      additionalContext: "Relais Fou du Roi : 15 min écoulées. Mets à jour ETAT.md (6 lignes) et la « Tâche en cours » de RELAIS.md maintenant, pour que Codex puisse reprendre exactement là si tu es coupé." } }))
  }
}
