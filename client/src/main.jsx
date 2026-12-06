import "./ui/tokens.css"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App.jsx"
import "./styles.css"
import "./ui/ui.css"
import { initAccount } from "./account.js"
import { applyTheme } from "./ui/theme.js"

applyTheme()

// Lien de partie reçu d'un ami : on lance la connexion au serveur tout de suite,
// en même temps que le chargement de la page de partie (audit U11).
if (/^\/partie\//.test(location.pathname)) import("./net.js").then((m) => m.connectSocket())

initAccount().catch(() => {})

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
)
