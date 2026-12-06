import LocalGame from "./components/LocalGame.jsx"
import CreateRoom from "./components/CreateRoom.jsx"
import JoinRoom from "./components/JoinRoom.jsx"
import RoomGame from "./components/RoomGame.jsx"
import Lesson from "./components/Lesson.jsx"
import Carnet, { Review } from "./components/Carnet.jsx"
import { TabBar, VideosPage, PlayPage, BeltsPage, AnalysisPage } from "./components/Tabs.jsx"
import { useEffect, useState } from "react"
import Intro from "./components/Intro.jsx"
import Feed from "./components/Feed.jsx"
import { ClubPage, CheckoutPage } from "./components/Club.jsx"
import AccountPage from "./components/Account.jsx"
import MeSpace, { PaymentsPage } from "./components/MeSpace.jsx"
import { RobotSetup, RobotGame } from "./components/RobotGame.jsx"
import Welcome, { shouldWelcome } from "./components/Welcome.jsx"
import { usePath } from "./router.jsx"
import { lessons } from "./lessons/index.js"

export default function App() {
  const path = usePath()
  const [welcome, setWelcome] = useState(shouldWelcome)
  const roomMatch = path.match(/^\/partie\/([A-Za-z0-9_-]{8,40})\/?$/)
  const lessonMatch = path.match(/^\/ecole\/([a-z0-9-]+)\/?$/)
  const reviewMatch = path.match(/^\/carnet\/([a-z0-9-]+)\/?$/)

  const fullGame = !!roomMatch || path === "/robot/partie"
  let page
  if (roomMatch) page = <RoomGame key={roomMatch[1]} roomKey={roomMatch[1]} />
  else if (lessonMatch) page = <Lesson key={lessonMatch[1]} id={lessonMatch[1]} />
  else if (path === "/jouer") page = <PlayPage />
  else if (path === "/robot") page = <RobotSetup />
  else if (path === "/club") page = <ClubPage />
  else if (path === "/club/paiement") page = <CheckoutPage />
  else if (path === "/compte") page = <AccountPage />
  else if (path === "/robot/partie") page = <RobotGame />
  else if (path === "/ceintures") page = <BeltsPage />
  else if (path === "/analyse") page = <AnalysisPage />
  else if (path === "/moi") page = <MeSpace />
  else if (path === "/moi/paiements") page = <PaymentsPage />
  else if (reviewMatch) page = <Review key={reviewMatch[1]} id={reviewMatch[1]} />
  else if (path === "/carnet" || path === "/carnet/") page = <Carnet />
  else if (path === "/local") page = <LocalGame />
  else if (path === "/creer") page = <CreateRoom />
  else if (path === "/rejoindre") page = <JoinRoom />
  else if (path === "/lecons") page = <VideosPage />
  else page = <Feed />

  // Titre de l'onglet (et de la page pour Google) selon la page
  useEffect(() => {
    const base = "Fou du Roi"
    const l = lessonMatch && lessons.find((x) => x.id === lessonMatch[1])
    document.title = l
      ? `${l.nom} · ${l.accroche} | ${base}`
      : path.startsWith("/carnet")
        ? `Mon carnet de pièges | ${base}`
        : path.startsWith("/robot")
          ? `Jouer contre le Fou | ${base}`
        : /^\/(jouer|creer|rejoindre|partie)/.test(path)
          ? `Jouer avec un ami | ${base}`
          : path === "/ceintures" ? `Ceintures | ${base}`
          : path === "/analyse" ? `Analyse | ${base}`
          : path === "/moi" ? `Moi | ${base}`
          : path === "/lecons" ? `Toutes les leçons | ${base}`
          : path.startsWith("/club") ? `Le Club | ${base}`
          : path === "/compte" ? `Mon compte | ${base}`
          : `${base} · Les échecs en vidéo, 1 minute par jour`
  }, [path])

  return (
    <div className={`app tabbed ${fullGame ? "in-game" : ""} ${page.type === Feed ? "on-feed" : ""}`}>
      {!roomMatch && <Intro />}
      {welcome && page.type === Feed && <Welcome onDone={() => setWelcome(false)} />}
      {!fullGame && <TabBar path={path} />}
      <div className="app-main" key={path}>{page}</div>
    </div>
  )
}
