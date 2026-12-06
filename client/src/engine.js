// Le moteur Stockfish (version « lite », 1,8 Mo, licence GPL : public/stockfish/COPYING.txt,
// source : https://github.com/nmrugg/stockfish.js). Il tourne dans le téléphone, dans un worker.
let worker = null
let pending = null // { resolve, lines }
let queue = Promise.resolve()

function getWorker() {
  if (worker) return worker
  worker = new Worker("/stockfish/stockfish-19-lite-single.js")
  worker.onmessage = (e) => {
    const line = typeof e.data === "string" ? e.data : ""
    if (!pending) return
    const sc = / score (cp|mate) (-?\d+)/.exec(line)
    if (sc && line.startsWith("info")) pending.score = sc[1] === "cp" ? { cp: +sc[2] } : { mate: +sc[2] }
    if (line.startsWith("bestmove")) {
      const p = pending
      pending = null
      p.resolve({ move: line.split(" ")[1], ...p.score })
    }
  }
  worker.postMessage("uci")
  worker.postMessage("setoption name Hash value 16")
  worker.postMessage("isready")
  return worker
}

export function warmEngine() {
  getWorker()
}

// Le meilleur coup (au format UCI, ex. « e2e4 ») pour une position, au niveau demandé.
export function bestMove(fen, opts) {
  return analyse(fen, opts).then((r) => r.move)
}

// Le meilleur coup + la note de la position, vue par le camp qui a le trait :
// { move, cp } (centipions) ou { move, mate } (mat en N ; négatif = il se fait mater).
export function analyse(fen, { skill = 20, depth, movetime } = {}) {
  const run = () =>
    new Promise((resolve) => {
      const w = getWorker()
      pending = { resolve }
      w.postMessage(`setoption name Skill Level value ${skill}`)
      w.postMessage(`position fen ${fen}`)
      w.postMessage(movetime ? `go movetime ${movetime}${depth ? ` depth ${depth}` : ""}` : `go depth ${depth ?? 10}`)
    })
  const p = queue.then(run)
  queue = p.catch(() => {})
  return p
}
