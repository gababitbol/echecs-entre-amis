import Home from "./components/Home.jsx"
import LocalGame from "./components/LocalGame.jsx"
import CreateRoom from "./components/CreateRoom.jsx"
import JoinRoom from "./components/JoinRoom.jsx"
import RoomGame from "./components/RoomGame.jsx"
import School from "./components/School.jsx"
import Lesson from "./components/Lesson.jsx"
import Carnet, { Review } from "./components/Carnet.jsx"
import { dueIds } from "./trapbook.js"
import { useEffect } from "react"
import { Link, usePath } from "./router.jsx"
import { lessons } from "./lessons/index.js"
import { t } from "./i18n/index.js"

export default function App() {
  const path = usePath()
  const roomMatch = path.match(/^\/salle\/(\d{4})\/?$/)
  const lessonMatch = path.match(/^\/ecole\/([a-z0-9-]+)\/?$/)
  const reviewMatch = path.match(/^\/carnet\/([a-z0-9-]+)\/?$/)

  const due = dueIds().length
  let page
  if (roomMatch) page = <RoomGame key={roomMatch[1]} code={roomMatch[1]} />
  else if (lessonMatch) page = <Lesson key={lessonMatch[1]} id={lessonMatch[1]} />
  else if (path === "/ecole" || path === "/ecole/") page = <School />
  else if (reviewMatch) page = <Review key={reviewMatch[1]} id={reviewMatch[1]} />
  else if (path === "/carnet" || path === "/carnet/") page = <Carnet />
  else if (path === "/local") page = <LocalGame />
  else if (path === "/creer") page = <CreateRoom />
  else if (path === "/rejoindre") page = <JoinRoom />
  else page = <Home />

  // Titre de l'onglet (et de la page pour Google) selon la page
  useEffect(() => {
    const base = "Fou du Roi"
    const l = lessonMatch && lessons.find((x) => x.id === lessonMatch[1])
    document.title = l
      ? `${l.nom} · ${l.accroche} | ${base}`
      : path.startsWith("/carnet")
        ? `Mon carnet de pièges | ${base}`
      : path.startsWith("/ecole")
        ? `Les 42 leçons en vidéo | ${base}`
        : path === "/creer" || path === "/rejoindre" || roomMatch
          ? `Jouer avec un ami | ${base}`
          : `${base} · L'école d'échecs en vidéo`
  }, [path])

  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">
          <img className="logo-img" src="/brand/mark.svg" alt="" width="30" height="30" />
          <span className="title">{t("app.title")}</span>
        </Link>
        <nav className="topnav">
          <Link to="/" className={path === "/" ? "active" : ""}>{t("nav.home")}</Link>
          <Link to="/ecole" className={path.startsWith("/ecole") ? "active" : ""}>{t("nav.school")}</Link>
          <Link to="/carnet" className={path.startsWith("/carnet") ? "active" : ""}>
            {t("nav.book")}{due > 0 && <span className="nav-badge">{due}</span>}
          </Link>
          <Link to="/creer" className={path === "/creer" || path === "/rejoindre" || path.startsWith("/salle") ? "active" : ""}>{t("nav.play")}</Link>
        </nav>
      </header>
      {page}
    </div>
  )
}
