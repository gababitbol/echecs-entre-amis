import { io } from "socket.io-client"

// Une seule connexion pour tout le site (même adresse que la page).
export const socket = io({ autoConnect: true })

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
