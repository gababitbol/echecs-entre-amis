import { io } from "socket.io-client"

// Une seule connexion pour tout le site. Par défaut, même adresse que la page ;
// sur Vercel (site statique), VITE_SOCKET_URL pointe vers le serveur des salles.
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || undefined
// Connexion ouverte seulement sur les pages de jeu en ligne (voir useSocket).
export const socket = io(SOCKET_URL, { autoConnect: false })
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
