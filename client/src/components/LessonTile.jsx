import { Link } from "../router.jsx"
import { Level } from "./Lesson.jsx"
import videos from "../videos.json"
import posters from "../posters.json"

// Vignette d'une leçon (image de la vidéo, nom, accroche, couleur jouée, niveau, progression)
export default function LessonTile({ lesson, state = {} }) {
  const poster = posters[lesson.id]
  return (
    <Link to={`/ecole/${lesson.id}`} className="tile">
      <span className="tile-img" style={poster ? { backgroundImage: `url(${poster})` } : undefined}>
        {!poster && <span className="tile-glyph">{lesson.couleur === "blancs" ? "♘" : "♞"}</span>}
        {videos[lesson.id] && <span className="tile-play">▶</span>}
        {state.reussi ? <span className="tile-state done">★</span> : state.vu ? <span className="tile-state">✓</span> : null}
      </span>
      <span className="tile-body">
        <strong>{lesson.nom}</strong>
        <small>{lesson.accroche}</small>
        <span className="tile-meta">
          <span className={`turn-dot ${lesson.couleur === "blancs" ? "w" : "b"}`} />
          <Level value={lesson.niveau} />
        </span>
      </span>
    </Link>
  )
}
