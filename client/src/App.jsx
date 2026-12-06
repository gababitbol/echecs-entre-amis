import { TabBar } from "./components/Tabs.jsx"
import { lazy, Suspense, useEffect, useState } from "react"
import Feed from "./components/Feed.jsx"
import Welcome, { shouldWelcome } from "./components/Welcome.jsx"
import { usePath, useScrollRestore } from "./router.jsx"
import { lessons } from "./lessons/index.js"
import OfflineBanner from "./ui/OfflineBanner.jsx"
import RouteBoundary from "./ui/RouteBoundary.jsx"
import FouBulle from "./fou/FouBulle.jsx"
import AideEcran, { AidePage } from "./aide/Aide.jsx"
import { saluer } from "./fou/fou.js"
import ToastHost from "./ui/Toast.jsx"
import InstallHint from "./ui/InstallHint.jsx"
import Skeleton from "./ui/Skeleton.jsx"

// Pages chargées à la demande : le fil vidéo (accueil) ne charge que ce qu'il lui faut.
const named = (load, name) => lazy(() => load().then((m) => ({ default: m[name] })))
const VideosPage = named(() => import("./components/Tabs.jsx"), "VideosPage")
const PlayPage = named(() => import("./components/Tabs.jsx"), "PlayPage")
const BeltsPage = lazy(() => import("./ceintures/CeinturesPage.jsx"))
const Examen = lazy(() => import("./ceintures/Examen.jsx"))
const MonDiplome = named(() => import("./ceintures/Diplome.jsx"), "MonDiplome")
const DiplomePublic = named(() => import("./ceintures/Diplome.jsx"), "DiplomePublic")
const AnalysisPage = lazy(() => import("./components/AnalyseFou.jsx"))
const LocalGame = lazy(() => import("./components/LocalGame.jsx"))
const CreateRoom = lazy(() => import("./components/CreateRoom.jsx"))
const JoinRoom = lazy(() => import("./components/JoinRoom.jsx"))
const RoomGame = lazy(() => import("./components/RoomGame.jsx"))
const Lesson = lazy(() => import("./components/Lesson.jsx"))
const Carnet = lazy(() => import("./components/Carnet.jsx"))
const Review = named(() => import("./components/Carnet.jsx"), "Review")
const ClubPage = named(() => import("./components/Club.jsx"), "ClubPage")
const CheckoutPage = named(() => import("./components/Club.jsx"), "CheckoutPage")
const AccountPage = lazy(() => import("./components/Account.jsx"))
const MeSpace = lazy(() => import("./components/MeSpace.jsx"))
const PaymentsPage = named(() => import("./components/MeSpace.jsx"), "PaymentsPage")
const RobotSetup = named(() => import("./components/RobotGame.jsx"), "RobotSetup")
const RobotGame = named(() => import("./components/RobotGame.jsx"), "RobotGame")
// Page cachée du système de design (noindex).
const DesignPage = lazy(() => import("./ui/DesignPage.jsx"))

export default function App() {
  const path = usePath()
  useScrollRestore(path)
  const [welcome, setWelcome] = useState(shouldWelcome)
  const roomMatch = path.match(/^\/partie\/([A-Za-z0-9_-]{8,40})\/?$/)
  const lessonMatch = path.match(/^\/ecole\/([a-z0-9-]+)\/?$/)
  const reviewMatch = path.match(/^\/carnet\/([a-z0-9-]+)\/?$/)
  const examenMatch = path.match(/^\/ceintures\/examen\/([1-7])\/?$/)
  const monDiplomeMatch = path.match(/^\/ceintures\/diplome\/([1-7])\/?$/)
  const diplomeMatch = path.match(/^\/diplome\/([A-Za-z0-9_-]{10,400})\/?$/)

  const fullGame = !!roomMatch || path === "/robot/partie"
  let page
  if (roomMatch) page = <RoomGame key={roomMatch[1]} roomKey={roomMatch[1]} />
  else if (lessonMatch) page = <Lesson key={lessonMatch[1]} id={lessonMatch[1]} />
  else if (path === "/jouer") page = <PlayPage />
  else if (path === "/robot") page = <RobotSetup />
  else if (path === "/club" || path === "/tarifs") page = <ClubPage />
  else if (path === "/club/paiement") page = <CheckoutPage />
  else if (path === "/compte") page = <AccountPage />
  else if (path === "/robot/partie") page = <RobotGame />
  else if (path === "/ceintures") page = <BeltsPage />
  else if (examenMatch) page = <Examen n={Number(examenMatch[1])} />
  else if (monDiplomeMatch) page = <MonDiplome n={Number(monDiplomeMatch[1])} />
  else if (diplomeMatch) page = <DiplomePublic code={diplomeMatch[1]} />
  else if (path === "/analyse") page = <AnalysisPage />
  else if (path === "/moi") page = <MeSpace />
  else if (path === "/moi/paiements") page = <PaymentsPage />
  else if (reviewMatch) page = <Review key={reviewMatch[1]} id={reviewMatch[1]} />
  else if (path === "/carnet" || path === "/carnet/") page = <Carnet />
  else if (path === "/local") page = <LocalGame />
  else if (path === "/creer") page = <CreateRoom />
  else if (path === "/rejoindre") page = <JoinRoom />
  else if (path === "/lecons") page = <VideosPage />
  else if (path === "/design") page = <DesignPage />
  else if (path === "/aide") page = <AidePage />
  else page = <Feed />

  // Le Fou salue : retour après une absence, ou bonjour le matin (pas pendant la présentation)
  useEffect(() => { if (welcome) return; const t = setTimeout(saluer, 1500); return () => clearTimeout(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps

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
          : path.startsWith("/ceintures") ? `Ceintures | ${base}`
          : path.startsWith("/diplome/") ? `Diplôme | ${base}`
          : path === "/analyse" ? `Analyse | ${base}`
          : path === "/moi" ? `Moi | ${base}`
          : path === "/lecons" ? `Toutes les leçons | ${base}`
          : path.startsWith("/club") || path === "/tarifs" ? `Tarifs | ${base}`
          : path === "/compte" ? `Mon compte | ${base}`
          : path === "/design" ? `Design | ${base}`
          : path === "/aide" ? `Comment ça marche | ${base}`
          : `${base} · Les échecs en vidéo, 1 minute par jour`
  }, [path])

  return (
    <div
      className={`app tabbed ${fullGame ? "in-game" : ""} ${page.type === Feed ? "on-feed" : ""}`}
      data-theme={fullGame || page.type === Feed ? "dark" : undefined}
    >
      <OfflineBanner />
      <ToastHost />
      <FouBulle />
      {!(welcome && page.type === Feed) && <AideEcran path={path} enJeu={fullGame} />}
      {welcome && page.type === Feed && <Welcome onDone={() => setWelcome(false)} />}
      {!fullGame && page.type !== Feed && <InstallHint />}
      {!fullGame && <TabBar path={path} />}
      <div className="app-main" key={path}><RouteBoundary><Suspense fallback={<PageSkeleton />}>{page}</Suspense></RouteBoundary></div>
    </div>
  )
}

// Pendant le chargement d'une page : sa forme, pas un écran blanc (phase 4).
function PageSkeleton() {
  return (
    <div className="page page-skeleton" aria-busy="true" aria-label="Chargement">
      <Skeleton width="55%" height={32} />
      <Skeleton height={88} radius="var(--radius-md)" />
      <Skeleton height={88} radius="var(--radius-md)" />
      <Skeleton height={88} radius="var(--radius-md)" />
    </div>
  )
}
