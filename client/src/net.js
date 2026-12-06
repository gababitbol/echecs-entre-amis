import { io } from "socket.io-client"

// Une seule connexion pour tout le site. Par défaut, même adresse que la page ;
// sur Vercel (site statique), VITE_SOCKET_URL pointe vers le serveur des salles.
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || undefined
// Connexion ouverte seulement sur les pages de jeu en ligne (voir useSocket).
export const socket = io(SOCKET_URL, { autoConnect: false, transports: SOCKET_URL ? ["websocket"] : undefined })
// « active » = déjà connecté OU en train de se connecter : ne jamais relancer une
// connexion en cours (sinon le serveur reçoit 2 demandes et la connexion se bloque).
export const connectSocket = () => { if (!socket.connected && !socket.active) socket.connect() }

// Jeton anonyme du joueur, créé à la première visite. Il permet de
// retrouver sa place dans une salle après un rechargement.
export function getPlayerToken() {
  let token = localStorage.getItem("playerToken")
  if (!token) {
    token = crypto.randomUUID().replace(/-/g, "")
    localStorage.setItem("playerToken", token)
  }
  return token
}

// Le serveur des salles (hébergement gratuit) s'endort quand personne ne joue :
// on le réveille dès qu'on ouvre l'onglet « Jouer ».
export function wakeServer() {
  const base = SOCKET_URL ?? ""
  fetch(`${base}/healthz`, { mode: "no-cors" }).catch(() => {})
  connectSocket()
}

// Envoie une demande au serveur et attend sa réponse. Si rien ne revient
// (connexion coupée en route), on reconnecte et on renvoie, jusqu'à 3 essais.
function ask(event, payload, okEvent, onSlow) {
  connectSocket()
  return new Promise((resolve, reject) => {
    let tries = 0
    let timer
    const slow = setTimeout(() => onSlow?.(), 4000) // serveur en train de se réveiller
    const done = () => {
      clearTimeout(slow)
      clearTimeout(timer)
      socket.off(okEvent, ok)
      socket.off("room:error", bad)
    }
    const ok = (data) => { done(); resolve(data) }
    const bad = ({ reason }) => { done(); reject(new Error(reason)) }
    socket.on(okEvent, ok)
    socket.on("room:error", bad)
    const send = () => {
      tries++
      // 1er essai : on laisse 25 s au serveur gratuit pour se réveiller ; ensuite 8 s.
      timer = setTimeout(retry, tries === 1 ? 25000 : 8000)
      socket.emit(event, payload)
    }
    const retry = () => {
      if (tries >= 3) {
        done()
        return reject(new Error("Le serveur des salles ne répond pas. Vérifie ta connexion et réessaie."))
      }
      // repartir sur une connexion propre, puis renvoyer la demande
      socket.disconnect()
      socket.connect()
      send()
    }
    send()
  })
}

// Crée une salle et renvoie son code. Réglages par défaut : 5 minutes, couleurs au hasard.
export function createRoom({ color = "random", time = 5, increment = 0, fou = false, jokers = false } = {}, onSlow) {
  return ask("room:create", { color, time, increment, fou, jokers, playerToken: getPlayerToken() }, "room:created", onSlow)
}

// Code à 4 chiffres → clé secrète de la partie
export function findRoom(code) {
  return ask("room:find", { code, playerToken: getPlayerToken() }, "room:found").then(({ key }) => key)
}
