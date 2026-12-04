import Home from "./components/Home.jsx"
import LocalGame from "./components/LocalGame.jsx"
import CreateRoom from "./components/CreateRoom.jsx"
import JoinRoom from "./components/JoinRoom.jsx"
import RoomGame from "./components/RoomGame.jsx"
import { Link, usePath } from "./router.jsx"
import { t } from "./i18n/index.js"

export default function App() {
  const path = usePath()
  const roomMatch = path.match(/^\/salle\/(\d{4})\/?$/)

  let page
  if (roomMatch) page = <RoomGame key={roomMatch[1]} code={roomMatch[1]} />
  else if (path === "/local") page = <LocalGame />
  else if (path === "/creer") page = <CreateRoom />
  else if (path === "/rejoindre") page = <JoinRoom />
  else page = <Home />

  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="logo">♞</span>
          <span className="title">{t("app.title")}</span>
        </Link>
      </header>
      {page}
    </div>
  )
}
