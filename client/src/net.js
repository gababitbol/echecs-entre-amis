import { io } from "socket.io-client"

// Une seule connexion pour tout le site. Par défaut, même adresse que la page ;
// sur Vercel (site statique), VITE_SOCKET_URL pointe vers le serveur des salles.
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || undefined
// Connexion ouverte seulement sur les pages de jeu en ligne (voir useSocket).
export const socket = io(SOCKET_URL, { autoConnect: false, transports: SOCKET_URL ? ["websocket"] : undefined })
export const connectSocket = () => { if (!socket.connected) socket.connect() }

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

// Crée une salle et renvoie son code. Réglages par défaut : 5 minutes, couleurs au hasard.
export function createRoom({ color = "random", time = 5, increment = 0 } = {}, onSlow) {
  connectSocket()
  return new Promise((resolve, reject) => {
    const done = () => {
      clearTimeout(slow)
      clearTimeout(fail)
      socket.off("room:created", ok)
      socket.off("room:error", bad)
    }
    const ok = (room) => { done(); resolve(room) } // { code, key }
    const bad = ({ reason }) => { done(); reject(new Error(reason)) }
    socket.on("room:created", ok)
    socket.on("room:error", bad)
    // emit est mis en attente par socket.io tant que la connexion n'est pas prête
    socket.emit("room:create", { color, time, increment, playerToken: getPlayerToken() })
    const slow = setTimeout(() => onSlow?.(), 4000) // serveur en train de se réveiller
    const fail = setTimeout(() => { done(); reject(new Error("Le serveur des salles ne répond pas. Réessaie dans un instant.")) }, 60000)
  })
}

// Code à 4 chiffres → clé secrète de la partie
export function findRoom(code) {
  connectSocket()
  return new Promise((resolve, reject) => {
    const done = () => {
      clearTimeout(fail)
      socket.off("room:found", ok)
      socket.off("room:error", bad)
    }
    const ok = ({ key }) => { done(); resolve(key) }
    const bad = ({ reason }) => { done(); reject(new Error(reason)) }
    socket.on("room:found", ok)
    socket.on("room:error", bad)
    socket.emit("room:find", { code, playerToken: getPlayerToken() })
    const fail = setTimeout(() => { done(); reject(new Error("Le serveur des salles ne répond pas. Réessaie dans un instant.")) }, 60000)
  })
}
