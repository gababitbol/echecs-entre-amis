import { Chess } from "chess.js"
import { randomBytes } from "node:crypto"
import { getGameStatus } from "../client/src/gameStatus.js"

// Toutes les salles vivent en mémoire (pas de base de données).
// code "4821" → salle
const rooms = new Map()
// clé secrète (16 caractères, impossible à deviner) → salle. C'est elle qui sert dans les liens.
const byKey = new Map()

export const ROOM_IDLE_MS = 30 * 60 * 1000 // supprimée après 30 min sans activité
export const ABANDON_MS = 60 * 1000 // absence au-delà de laquelle l'adversaire peut réclamer la victoire
export const CHAT_MAX = 200
const CHAT_KEEP = 50

// Cadences autorisées (minutes + secondes d'incrément). null = sans horloge.
export const TIME_CONTROLS = [
  { time: 3, increment: 2 },
  { time: 5, increment: 0 },
  { time: 10, increment: 0 },
]

const other = (c) => (c === "w" ? "b" : "w")

function randomCode() {
  return String(Math.floor(Math.random() * 10000)).padStart(4, "0")
}

function uniqueCode() {
  if (rooms.size >= 9000) throw new Error("Trop de salles ouvertes")
  let code
  do code = randomCode()
  while (rooms.has(code))
  return code
}

function parseClock(time, increment) {
  const tc = TIME_CONTROLS.find((c) => c.time === Number(time) && c.increment === Number(increment))
  return tc ? { initial: tc.time * 60_000, increment: tc.increment * 1000 } : null
}

function freshGame(room) {
  room.chess = new Chess()
  room.result = null
  room.drawOffer = null // couleur qui propose la nulle
  room.rematch = { w: false, b: false }
  room.clocks = room.clock ? { w: room.clock.initial, b: room.clock.initial } : null
  room.turnStartedAt = null // horloge du joueur au trait lancée à cet instant
}

// Options qui demandent l'accord des DEUX joueurs : « Fou commentateur » et « Partie avec jokers ».
export const OPTIONS = ["fou", "jokers"]

export function createRoom({ color, time, increment, fou, jokers } = {}) {
  const code = uniqueCode()
  const creatorColor = color === "w" || color === "b" ? color : Math.random() < 0.5 ? "w" : "b"
  const key = randomBytes(12).toString("base64url")
  const room = {
    code,
    key,
    creatorColor,
    clock: parseClock(time, increment),
    // jeton du joueur assis à chaque couleur (null = place libre)
    seats: { w: null, b: null },
    away: { w: null, b: null }, // instant où le joueur s'est déconnecté
    chat: [],
    gameNumber: 1,
    lastActivity: Date.now(),
    // choix de chaque joueur ; le créateur a choisi en créant la salle
    options: { fou: { w: false, b: false }, jokers: { w: false, b: false } },
    creatorOptions: { fou: fou === true, jokers: jokers === true },
  }
  freshGame(room)
  rooms.set(code, room)
  byKey.set(key, room)
  return room
}

export function getRoomByKey(key) {
  return byKey.get(String(key ?? ""))
}

// Une salle est privée : seuls ses deux joueurs y entrent.
export function canEnter(room, token) {
  if (room.seats.w === token || room.seats.b === token) return true
  return !room.seats.w || !room.seats.b
}

export function getRoom(code) {
  return rooms.get(String(code ?? ""))
}

export function allRooms() {
  return rooms.values()
}

export function touch(room) {
  room.lastActivity = Date.now()
}

// Donne une place au joueur : sa place s'il en avait déjà une (même jeton),
// sinon la couleur choisie par le créateur, sinon la place libre, sinon spectateur.
export function seatPlayer(room, token) {
  if (room.seats.w === token) return "w"
  if (room.seats.b === token) return "b"
  const isFirst = !room.seats.w && !room.seats.b
  const preferred = isFirst ? room.creatorColor : room.seats.w ? "b" : "w"
  if (!room.seats[preferred]) {
    room.seats[preferred] = token
    if (isFirst) {
      room.firstToken = token
      for (const o of OPTIONS) room.options[o][preferred] = room.creatorOptions[o]
    }
    return preferred
  }
  return "spectator"
}

// Identifiant stable d'un joueur dans la salle : "p1" (créateur), "p2", ou "spectator"
export function playerId(room, token) {
  if (token && token === room.firstToken) return "p1"
  const c = colorOf(room, token)
  return c === "spectator" ? "spectator" : "p2"
}

export function colorOf(room, token) {
  if (token && room.seats.w === token) return "w"
  if (token && room.seats.b === token) return "b"
  return "spectator"
}

const isPlaying = (room) => !room.result && !!room.seats.w && !!room.seats.b

// ---------- Horloges (calculées uniquement ici, avec Date.now()) ----------

// L'horloge ne tourne qu'à partir du 2e demi-coup : chaque joueur a son
// premier coup « gratuit », comme sur les sites d'échecs.
function clockRunning(room) {
  return !!room.clocks && isPlaying(room) && room.turnStartedAt !== null
}

// Temps restant (ms) de chaque joueur à l'instant `now`
export function remaining(room, now = Date.now()) {
  if (!room.clocks) return null
  const r = { ...room.clocks }
  if (clockRunning(room)) {
    const turn = room.chess.turn()
    r[turn] = Math.max(0, r[turn] - (now - room.turnStartedAt))
  }
  return r
}

// Le joueur au trait n'a plus de temps ? → fin de partie.
// Renvoie true si la partie vient de se terminer.
export function checkTimeout(room, now = Date.now()) {
  if (!clockRunning(room)) return false
  const turn = room.chess.turn()
  if (remaining(room, now)[turn] > 0) return false
  room.clocks[turn] = 0
  room.turnStartedAt = null
  const winner = other(turn)
  // Temps écoulé mais l'adversaire ne peut pas mater → nulle.
  if (cannotMate(room.chess, winner)) endGame(room, null, "timeoutDraw")
  else endGame(room, winner, "timeout")
  return true
}

function cannotMate(chess, color) {
  const pieces = chess.board().flat().filter((p) => p && p.color === color && p.type !== "k")
  return pieces.length === 0 || (pieces.length === 1 && (pieces[0].type === "b" || pieces[0].type === "n"))
}

function endGame(room, winner, reason) {
  if (room.clocks && room.turnStartedAt !== null) {
    room.clocks = remaining(room)
  }
  room.turnStartedAt = null
  room.drawOffer = null
  room.result = {
    result: winner === "w" ? "1-0" : winner === "b" ? "0-1" : "1/2-1/2",
    reason,
    winner,
  }
}

// ---------- Coups ----------

// Le serveur est le seul juge : on vérifie le tour, la présence des deux joueurs
// et la légalité avec sa propre instance chess.js.
export function playMove(room, token, { from, to, promotion } = {}) {
  const now = Date.now()
  if (checkTimeout(room, now)) return { ok: false, reason: "Temps écoulé.", ended: true }
  if (room.result) return { ok: false, reason: "La partie est terminée." }
  const color = colorOf(room, token)
  if (color === "spectator") return { ok: false, reason: "Tu es spectateur." }
  if (!room.seats.w || !room.seats.b) return { ok: false, reason: "En attente de l'adversaire." }
  if (room.chess.turn() !== color) return { ok: false, reason: "Ce n'est pas ton tour." }
  if (typeof from !== "string" || typeof to !== "string") return { ok: false, reason: "Coup invalide." }
  if (promotion !== undefined && !["q", "r", "b", "n"].includes(promotion)) {
    return { ok: false, reason: "Promotion invalide." }
  }

  let move
  try {
    move = room.chess.move({ from, to, promotion })
  } catch {
    return { ok: false, reason: "Coup illégal." }
  }

  touch(room)
  room.drawOffer = null // jouer un coup annule toute proposition de nulle

  if (room.clocks) {
    if (room.turnStartedAt !== null) {
      room.clocks[color] = Math.max(0, room.clocks[color] - (now - room.turnStartedAt)) + room.clock.increment
    }
    // L'horloge démarre dès le premier coup des blancs (celle des noirs part tout de suite)
    room.turnStartedAt = room.chess.history().length >= 1 ? now : null
  }

  const status = getGameStatus(room.chess)
  if (status.over) endGame(room, status.winner, status.reason)
  return { ok: true, move }
}

// ---------- Abandon, nulle, revanche, absence ----------

export function resign(room, token) {
  const color = colorOf(room, token)
  if (color === "spectator") return { ok: false, reason: "Tu es spectateur." }
  if (!isPlaying(room)) return { ok: false, reason: "Pas de partie en cours." }
  endGame(room, other(color), "resign")
  touch(room)
  return { ok: true }
}

export function offerDraw(room, token) {
  const color = colorOf(room, token)
  if (color === "spectator" || !isPlaying(room)) return { ok: false, reason: "Impossible maintenant." }
  if (room.drawOffer === other(color)) return acceptDraw(room, token) // les deux veulent la nulle
  room.drawOffer = color
  touch(room)
  return { ok: true, by: color }
}

export function acceptDraw(room, token) {
  const color = colorOf(room, token)
  if (color === "spectator" || !isPlaying(room) || room.drawOffer !== other(color)) {
    return { ok: false, reason: "Aucune nulle proposée." }
  }
  endGame(room, null, "agreement")
  touch(room)
  return { ok: true, ended: true }
}

export function declineDraw(room, token) {
  const color = colorOf(room, token)
  if (color === "spectator" || room.drawOffer !== other(color)) return { ok: false }
  room.drawOffer = null
  return { ok: true }
}

// Revanche : quand les deux joueurs la demandent, nouvelle partie avec les couleurs inversées.
export function offerRematch(room, token) {
  const color = colorOf(room, token)
  if (color === "spectator" || !room.result) return { ok: false, reason: "Impossible maintenant." }
  room.rematch[color] = true
  touch(room)
  if (!room.rematch.w || !room.rematch.b) return { ok: true, started: false }
  room.seats = { w: room.seats.b, b: room.seats.w }
  room.away = { w: room.away.b, b: room.away.w }
  // chaque accord suit son joueur, pas sa couleur (sinon l'accord de l'un passerait à l'autre)
  for (const o of OPTIONS) room.options[o] = { w: room.options[o].b, b: room.options[o].w }
  room.gameNumber += 1
  freshGame(room)
  return { ok: true, started: true }
}

// Met à jour qui est absent depuis quand (appelé à chaque (dé)connexion)
export function updatePresence(room, connectedTokens, now = Date.now()) {
  for (const c of ["w", "b"]) {
    const token = room.seats[c]
    if (!token || connectedTokens.has(token)) room.away[c] = null
    else if (room.away[c] === null) room.away[c] = now
  }
}

export function claimVictory(room, token, now = Date.now()) {
  const color = colorOf(room, token)
  if (color === "spectator" || !isPlaying(room)) return { ok: false, reason: "Impossible maintenant." }
  const since = room.away[other(color)]
  if (since === null || now - since < ABANDON_MS) {
    return { ok: false, reason: "Ton adversaire n'est pas absent depuis 60 secondes." }
  }
  endGame(room, color, "abandon")
  touch(room)
  return { ok: true }
}

// ---------- Chat ----------

export function addChat(room, token, text) {
  if (typeof text !== "string") return null
  const clean = text.replace(/\s+/g, " ").trim().slice(0, CHAT_MAX)
  if (!clean) return null
  // auteur = joueur 1 / joueur 2 (stable même quand les couleurs changent à la revanche)
  const msg = { id: Date.now() + Math.random(), from: playerId(room, token), text: clean }
  room.chat.push(msg)
  if (room.chat.length > CHAT_KEEP) room.chat.shift()
  touch(room)
  return msg
}

// Un joueur coche / décoche une option. Seulement avant le 1er coup (sinon on changerait les règles en cours).
export function setOption(room, token, name, value) {
  const color = colorOf(room, token)
  if (color === "spectator") return { ok: false, reason: "Tu regardes la partie." }
  if (!OPTIONS.includes(name)) return { ok: false, reason: "Option inconnue." }
  if (room.chess.history().length > 0 && !room.result) return { ok: false, reason: "La partie a commencé : les options sont fixées." }
  room.options[name][color] = value === true
  return { ok: true }
}

// ---------- État envoyé aux navigateurs ----------

export function publicState(room, connectedTokens, now = Date.now()) {
  const history = room.chess.history({ verbose: true })
  const last = history.at(-1)
  const seat = (c) => ({
    taken: !!room.seats[c],
    id: room.seats[c] ? playerId(room, room.seats[c]) : null,
    connected: connectedTokens.has(room.seats[c]),
    // depuis combien de ms le joueur est absent (null = présent)
    awayFor: room.away[c] === null ? null : now - room.away[c],
  })
  return {
    code: room.code,
    key: room.key,
    gameNumber: room.gameNumber,
    fen: room.chess.fen(),
    pgn: room.chess.pgn(),
    history: history.map((m) => m.san),
    lastMove: last ? { from: last.from, to: last.to } : null,
    turn: room.chess.turn(),
    players: { w: seat("w"), b: seat("b") },
    clock: room.clock && { initial: room.clock.initial, increment: room.clock.increment },
    // temps restant au moment de l'envoi + qui est en train de perdre du temps
    clocks: room.clocks && { ...remaining(room, now), running: clockRunning(room) ? room.chess.turn() : null },
    drawOffer: room.drawOffer,
    rematch: room.rematch,
    status: room.result ? "over" : isPlaying(room) ? "playing" : "waiting",
    result: room.result,
    abandonMs: ABANDON_MS,
    // ce que chaque joueur a coché, et ce qui est actif (les deux d'accord)
    options: Object.fromEntries(OPTIONS.map((o) => [o, { w: room.options[o].w, b: room.options[o].b, actif: room.options[o].w && room.options[o].b }])),
  }
}

export function cleanupIdleRooms(now = Date.now()) {
  for (const [code, room] of rooms) {
    if (now - room.lastActivity > ROOM_IDLE_MS) {
      rooms.delete(code)
      byKey.delete(room.key)
    }
  }
}
