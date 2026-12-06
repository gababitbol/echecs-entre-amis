import "./ui/tokens.css"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App.jsx"
import "./styles.css"
import "./ui/ui.css"
import { initAccount } from "./account.js"
import { applyTheme } from "./ui/theme.js"

applyTheme()

initAccount().catch(() => {})

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
)
