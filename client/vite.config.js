import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import { spawn } from "node:child_process"
import net from "node:net"
import { fileURLToPath } from "node:url"

const SERVER_PORT = 3001

// En développement, `npm run dev` lance aussi le serveur des salles (port 3001)
// s'il ne tourne pas déjà. Sans lui, « Créer la salle » ne reçoit jamais de code.
function gameServer() {
  let child
  return {
    name: "game-server",
    apply: "serve",
    async configureServer() {
      const busy = await new Promise((resolve) => {
        const s = net.connect(SERVER_PORT, "127.0.0.1")
        s.once("connect", () => { s.destroy(); resolve(true) })
        s.once("error", () => resolve(false))
      })
      if (busy || child) return
      const entry = fileURLToPath(new URL("../server/index.js", import.meta.url))
      child = spawn(process.execPath, ["--watch", entry], { stdio: "inherit" })
      const stop = () => child?.kill()
      process.once("exit", stop)
      process.once("SIGINT", () => { stop(); process.exit() })
      process.once("SIGTERM", () => { stop(); process.exit() })
    },
  }
}

export default defineConfig({
  plugins: [react(), gameServer()],
  server: {
    host: true,
    port: 5180,
    // En développement, socket.io est relayé vers le serveur Node (port 3001)
    proxy: {
      "/socket.io": { target: `http://localhost:${SERVER_PORT}`, ws: true },
      "/api": { target: `http://localhost:${SERVER_PORT}` },
    },
  },
})
