import express from "express"
import { createServer } from "node:http"
import { Server } from "socket.io"
import path from "node:path"
import fs from "node:fs"
import { fileURLToPath } from "node:url"
import {
  playerId, createRoom, getRoom, getRoomByKey, canEnter, allRooms, seatPlayer, colorOf, playMove, publicState, cleanupIdleRooms, touch,
  checkTimeout, resign, offerDraw, acceptDraw, declineDraw, offerRematch, updatePresence, claimVictory, addChat,
  setOption,
} from "./rooms.js"

const PORT = process.env.PORT || 3001
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DIST = path.join(__dirname, "../client/dist")

const app = express()
const server = createServer(app)
// Si le site est servi ailleurs (Vercel), autoriser ces adresses (séparées par des virgules)
const ORIGINS = (process.env.ALLOWED_ORIGINS || "").split(",").map((o) => o.trim()).filter(Boolean)
const io = new Server(server, ORIGINS.length ? { cors: { origin: ORIGINS } } : {})

// Pour l'hébergeur : « le serveur est vivant »
app.get("/healthz", (_req, res) => res.send("ok"))

// « Le Fou analyse tes parties » : même code que la fonction Vercel /api/parties
app.get("/api/parties", async (req, res) => {
  try {
    const { repondre } = await import("../client/api/_parties.js")
    await repondre(req.query, res)
  } catch {
    res.status(500).json({ erreur: "indisponible", message: "Petit bug de mon côté. Réessaie dans 1 minute." })
  }
})

// En production, le même serveur sert le site construit (client/dist).
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST, { index: false, redirect: false, maxAge: "1h" }))
  app.get(/^(?!\/socket\.io).*/, (_req, res) => res.sendFile(path.join(DIST, "index.html")))
}

const isToken = (t) => typeof t === "string" && t.length >= 16 && t.length <= 64

// Jetons des joueurs actuellement connectés à une salle
function connectedTokens(code) {
  const tokens = new Set()
  for (const id of io.sockets.adapter.rooms.get(code) ?? []) {
    const s = io.sockets.sockets.get(id)
    if (s?.data.token) tokens.add(s.data.token)
  }
  return tokens
}

// Chaque socket reçoit l'état + sa propre couleur
function broadcastState(room) {
  const tokens = connectedTokens(room.code)
  updatePresence(room, tokens)
  const state = publicState(room, tokens)
  for (const id of io.sockets.adapter.rooms.get(room.code) ?? []) {
    const s = io.sockets.sockets.get(id)
    if (s) s.emit("room:state", { ...state, you: colorOf(room, s.data.token), youId: playerId(room, s.data.token) })
  }
}

function announceEnd(room) {
  broadcastState(room)
  io.to(room.code).emit("game:over", room.result)
}

function leaveCurrentRoom(socket) {
  const code = socket.data.code
  if (!code) return
  socket.leave(code)
  socket.data.code = null
  const room = getRoom(code)
  if (room) broadcastState(room)
}

io.on("connection", (socket) => {
  const currentRoom = () => getRoom(socket.data.code)
  const fail = (reason) => socket.emit("action:rejected", { reason })

  socket.on("room:create", ({ color, time, increment, fou, jokers, playerToken } = {}) => {
    if (!isToken(playerToken)) return socket.emit("room:error", { reason: "Jeton invalide." })
    const room = createRoom({ color, time, increment, fou, jokers })
    seatPlayer(room, playerToken)
    socket.emit("room:created", { code: room.code, key: room.key })
  })

  // Code à 4 chiffres tapé par l'ami → clé secrète de la salle (limité contre les essais au hasard)
  socket.on("room:find", ({ code, playerToken } = {}) => {
    const now = Date.now()
    socket.data.tries = (socket.data.tries ?? []).filter((t) => now - t < 60_000)
    if (socket.data.tries.length >= 8) return socket.emit("room:error", { reason: "Trop d'essais. Attends une minute." })
    socket.data.tries.push(now)
    const room = getRoom(code)
    if (!room) return socket.emit("room:error", { reason: "Aucune salle avec ce code. Vérifie les 4 chiffres." })
    if (!canEnter(room, playerToken)) return socket.emit("room:error", { reason: "Cette salle est déjà complète." })
    socket.emit("room:found", { key: room.key })
  })

  socket.on("room:join", ({ key, playerToken } = {}) => {
    if (!isToken(playerToken)) return socket.emit("room:error", { reason: "Jeton invalide." })
    const room = getRoomByKey(key)
    if (!room) return socket.emit("room:error", { reason: "Cette partie n'existe plus (elle a peut-être expiré)." })
    if (!canEnter(room, playerToken)) return socket.emit("room:error", { reason: "Cette partie est privée et déjà complète." })
    if (socket.data.code && socket.data.code !== room.code) leaveCurrentRoom(socket)
    socket.data.token = playerToken
    socket.data.code = room.code
    socket.join(room.code)
    seatPlayer(room, playerToken)
    touch(room)
    socket.emit("chat:history", room.chat)
    broadcastState(room)
  })

  socket.on("move", (move = {}) => {
    const room = currentRoom()
    if (!room) return socket.emit("move:rejected", { reason: "Pas de salle." })
    const res = playMove(room, socket.data.token, move)
    if (!res.ok) {
      socket.emit("move:rejected", { reason: res.reason })
      if (res.ended) return announceEnd(room)
      // renvoyer l'état officiel pour remettre le plateau en place
      const tokens = connectedTokens(room.code)
      socket.emit("room:state", {
        ...publicState(room, tokens),
        you: colorOf(room, socket.data.token),
        youId: playerId(room, socket.data.token),
      })
      return
    }
    socket.emit("move:accepted", { san: res.move.san })
    if (room.result) announceEnd(room)
    else broadcastState(room)
  })

  socket.on("resign", () => {
    const room = currentRoom()
    if (!room) return
    const res = resign(room, socket.data.token)
    if (!res.ok) return fail(res.reason)
    announceEnd(room)
  })

  socket.on("draw:offer", () => {
    const room = currentRoom()
    if (!room) return
    const res = offerDraw(room, socket.data.token)
    if (!res.ok) return fail(res.reason)
    if (res.ended) return announceEnd(room)
    socket.to(room.code).emit("draw:offered", { by: res.by })
    broadcastState(room)
  })

  socket.on("draw:accept", () => {
    const room = currentRoom()
    if (!room) return
    const res = acceptDraw(room, socket.data.token)
    if (!res.ok) return fail(res.reason)
    announceEnd(room)
  })

  socket.on("draw:decline", () => {
    const room = currentRoom()
    if (!room) return
    if (declineDraw(room, socket.data.token).ok) broadcastState(room)
  })

  const rematch = () => {
    const room = currentRoom()
    if (!room) return
    const res = offerRematch(room, socket.data.token)
    if (!res.ok) return fail(res.reason)
    if (res.started) io.to(room.code).emit("rematch:start", { gameNumber: room.gameNumber })
    broadcastState(room)
  }
  socket.on("rematch:offer", rematch)
  socket.on("rematch:accept", rematch)

  socket.on("claim:victory", () => {
    const room = currentRoom()
    if (!room) return
    const res = claimVictory(room, socket.data.token)
    if (!res.ok) return fail(res.reason)
    announceEnd(room)
  })

  // Anti-spam simple : un message toutes les 400 ms au plus
  let lastChat = 0
  socket.on("chat", ({ text } = {}) => {
    const room = currentRoom()
    if (!room) return
    const now = Date.now()
    if (now - lastChat < 400) return
    lastChat = now
    const msg = addChat(room, socket.data.token, text)
    if (msg) io.to(room.code).emit("chat", msg)
  })

  socket.on("room:option", ({ name, value } = {}) => {
    const room = currentRoom()
    if (!room) return fail("Pas de salle.")
    const res = setOption(room, socket.data.token, name, value)
    if (!res.ok) return fail(res.reason)
    touch(room)
    broadcastState(room)
  })

  socket.on("room:leave", () => leaveCurrentRoom(socket))

  socket.on("disconnect", () => {
    const room = currentRoom()
    if (room) broadcastState(room)
  })
})

// Toutes les 250 ms : un joueur a-t-il dépassé son temps ?
setInterval(() => {
  const now = Date.now()
  for (const room of allRooms()) {
    if (checkTimeout(room, now)) announceEnd(room)
  }
}, 250)

// Toutes les 5 s : rafraîchir les compteurs d'absence pour que le bouton
// « Réclamer la victoire » apparaisse au bon moment.
setInterval(() => {
  for (const room of allRooms()) {
    if (!room.result && (room.away.w !== null || room.away.b !== null)) broadcastState(room)
  }
}, 5000)

setInterval(cleanupIdleRooms, 60 * 1000)

server.listen(PORT, () => {
  console.log(`Serveur échecs prêt sur http://localhost:${PORT}`)
})
