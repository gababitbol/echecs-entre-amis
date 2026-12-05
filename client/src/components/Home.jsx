import { useState } from "react"
import { Link } from "../router.jsx"
import { lessons } from "../lessons/index.js"
import { getProgress, getStreak } from "../progress.js"
import DailyPuzzle from "./DailyPuzzle.jsx"
import LessonTile from "./LessonTile.jsx"
import videos from "../videos.json"
import posters from "../posters.json"
import { t } from "../i18n/index.js"
import { videoUrl } from "../media.js"
import { SOCIALS, REPO, HANDLE } from "../brand.js"

const LEVELS = [1, 2, 3]
const ROWS = ["piege", "mat-rapide", "partie-celebre"]
const HERO_VIDEO = "mat-de-legal"

// Page d'accueil « école » : on apprend d'abord, et on joue avec ses amis en plus.
export default function Home() {
  const progress = getProgress()
  const streak = getStreak()
  const seen = lessons.filter((l) => progress[l.id]?.vu).length
  const mastered = lessons.filter((l) => progress[l.id]?.reussi).length
  const started = seen > 0 || mastered > 0
  // la prochaine leçon : la première pas encore réussie, dans l'ordre du parcours
  const path = [...lessons].sort((a, b) => a.niveau - b.niveau || a.ordre - b.ordre)
  const nextLesson = path.find((l) => !progress[l.id]?.vu) ?? path.find((l) => !progress[l.id]?.reussi) ?? path[0]

  return (
    <main className="home2">
      {/* ---------- Bandeau principal ---------- */}
      <section className="hero">
        <div className="hero-text">
          <span className="kicker">🎓 {t("home.kicker")}</span>
          <h1>{t("home.title.a")} <em>{t("home.title.em")}</em> {t("home.title.b")}</h1>
          <p className="hero-sub">{t("home.sub")}</p>
          <div className="hero-ctas">
            <Link to={`/ecole/${nextLesson.id}`} className="btn primary big">
              ▶ {started ? t("home.continue") : t("home.start")}
            </Link>
            <a href="#defi" className="btn big ghost">🧩 {t("home.tryDaily")}</a>
          </div>
          {started ? (
            <div className="stats">
              <span className="stat">🔥 {streak > 0 ? <><strong>{streak}</strong> {t(streak > 1 ? "home.days" : "home.day")}</> : t("home.streakStart")}</span>
              <span className="stat">✓ <strong>{seen}</strong>/{lessons.length} {t("home.seen")}</span>
              <span className="stat">★ <strong>{mastered}</strong> {t("home.mastered")}</span>
            </div>
          ) : (
            <div className="stats">
              <span className="stat"><strong>{lessons.length}</strong> {t("home.lessons")}</span>
              <span className="stat">{t("home.free")}</span>
              <span className="stat">{t("home.noAccount")}</span>
            </div>
          )}
        </div>
        {videos[HERO_VIDEO] && <HeroPhone />}
      </section>

      {/* ---------- Comment ça marche ---------- */}
      <section className="how">
        {["watch", "slow", "practice"].map((k, i) => (
          <div key={k} className="how-step">
            <span className="how-num">{i + 1}</span>
            <strong>{t(`home.how.${k}`)}</strong>
            <small>{t(`home.how.${k}.sub`)}</small>
          </div>
        ))}
      </section>

      <div id="defi">
        <DailyPuzzle />
      </div>

      {/* ---------- Ce que tu vas apprendre ---------- */}
      <section>
        <div className="section-head">
          <h2>📚 {t("home.learn")}</h2>
        </div>
        <div className="learn-grid">
          {ROWS.map((cat) => {
            const list = lessons.filter((l) => l.categorie === cat)
            return (
              <a key={cat} href={`#row-${cat}`} className={`learn-card ${cat}`}>
                <span className="learn-count">{list.length}</span>
                <strong>{t(`home.learn.${cat}`)}</strong>
                <small>{t(`home.learn.${cat}.sub`)}</small>
              </a>
            )
          })}
          <Link to="/creer" className="learn-card play">
            <span className="learn-count">♞</span>
            <strong>{t("home.learn.play")}</strong>
            <small>{t("home.learn.play.sub")}</small>
          </Link>
        </div>
      </section>

      {/* ---------- Parcours par niveau ---------- */}
      <section>
        <div className="section-head">
          <h2>🗺️ {t("home.path")}</h2>
          <Link to="/ecole" className="text-link">{t("home.all")} →</Link>
        </div>
        <Badges progress={progress} streak={streak} path={path} />
        <div className="levels">
          {LEVELS.map((n) => {
            const list = path.filter((l) => l.niveau === n)
            const done = list.filter((l) => progress[l.id]?.vu).length
            const next = list.find((l) => !progress[l.id]?.vu)
            return (
              <div key={n} className={`level-card lv${n}`}>
                <div className="level-top">
                  <strong>{t(`home.level.${n}`)}</strong>
                  <small>{done}/{list.length}</small>
                </div>
                <div className="bar"><span style={{ width: `${(done / list.length) * 100}%` }} /></div>
                <div className="nodes">
                  {list.map((l) => {
                    const p = progress[l.id] ?? {}
                    return (
                      <Link
                        key={l.id}
                        to={`/ecole/${l.id}`}
                        className={`node ${p.reussi ? "done" : p.vu ? "seen" : ""} ${next?.id === l.id ? "next" : ""}`}
                      >
                        <span className="node-dot">{p.reussi ? "★" : p.vu ? "✓" : ""}</span>
                        <span className="node-tip">{l.nom}</span>
                      </Link>
                    )
                  })}
                </div>
                {next && (
                  <Link to={`/ecole/${next.id}`} className="level-next">
                    {t("home.next")} <strong>{next.nom}</strong> →
                  </Link>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* ---------- Rangées de leçons ---------- */}
      {ROWS.map((cat) => (
        <section key={cat} id={`row-${cat}`}>
          <div className="section-head">
            <h2>{t(`home.row.${cat}`)}</h2>
          </div>
          <div className="row-scroll">
            {lessons
              .filter((l) => l.categorie === cat)
              .map((l) => (
                <LessonTile key={l.id} lesson={l} state={progress[l.id]} />
              ))}
          </div>
        </section>
      ))}

      {/* ---------- Pour qui ? ---------- */}
      <section>
        <div className="section-head">
          <h2>🙋 {t("home.who")}</h2>
        </div>
        <div className="who-grid">
          {["beginner", "club", "parent"].map((k) => (
            <div key={k} className="who-card">
              <span className="who-emoji">{t(`home.who.${k}.emoji`)}</span>
              <strong>{t(`home.who.${k}`)}</strong>
              <small>{t(`home.who.${k}.sub`)}</small>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Jouer ---------- */}
      <section className="play-block">
        <div className="section-head">
          <h2>♟ {t("home.playTitle")}</h2>
        </div>
        <p className="muted">{t("home.tagline")}</p>
        <div className="play-actions">
          <Link to="/creer" className="big-btn primary">
            <span className="big-icon">＋</span>
            <span>
              <strong>{t("home.create")}</strong>
              <small>{t("home.create.sub")}</small>
            </span>
          </Link>
          <Link to="/rejoindre" className="big-btn">
            <span className="big-icon">⌨</span>
            <span>
              <strong>{t("home.join")}</strong>
              <small>{t("home.join.sub")}</small>
            </span>
          </Link>
          <Link to="/local" className="big-btn">
            <span className="big-icon">⇄</span>
            <span>
              <strong>{t("home.localTitle")}</strong>
              <small>{t("home.local.sub")}</small>
            </span>
          </Link>
        </div>
      </section>

      {/* ---------- Réseaux : un piège par jour ---------- */}
      {SOCIALS.length > 0 && (
        <section className="follow">
          <div>
            <h2>📲 {t("home.follow")}</h2>
            <p className="muted">{t("home.follow.sub", { handle: HANDLE })}</p>
          </div>
          <div className="follow-btns">
            {SOCIALS.map((s) => (
              <a key={s.name} className="btn" href={s.url} target="_blank" rel="noreferrer">{s.name}</a>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Questions ---------- */}
      <section className="faq">
        <div className="section-head">
          <h2>❓ {t("home.faq")}</h2>
        </div>
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <details key={n}>
            <summary>{t(`home.faq.q${n}`)}</summary>
            <p>{t(`home.faq.a${n}`)}</p>
          </details>
        ))}
      </section>

      {/* ---------- Dernier appel ---------- */}
      <section className="final-cta">
        <img src="/brand/mark.svg" alt="" width="72" height="72" />
        <h2>{t("home.final")}</h2>
        <p className="muted">{t("home.final.sub")}</p>
        <Link to={`/ecole/${nextLesson.id}`} className="btn primary big">▶ {started ? t("home.continue") : t("home.start")}</Link>
      </section>

      <footer className="foot">
        <div className="foot-brand">
          <img src="/brand/mark.svg" alt="" width="28" height="28" />
          <strong>{t("app.title")}</strong>
        </div>
        <small>{t("home.footer")}</small>
        <nav className="foot-links">
          <Link to="/ecole">{t("nav.school")}</Link>
          <Link to="/creer">{t("home.create")}</Link>
          <Link to="/rejoindre">{t("home.join")}</Link>
          {SOCIALS.map((s) => (
            <a key={s.name} href={s.url} target="_blank" rel="noreferrer">{s.name}</a>
          ))}
          <a href={REPO} target="_blank" rel="noreferrer">{t("home.code")}</a>
        </nav>
      </footer>
    </main>
  )
}

// Téléphone qui montre une vraie vidéo, avec la démo ×1 / ×0,5
function HeroPhone() {
  const [slow, setSlow] = useState(false)
  const lent = videos[HERO_VIDEO]?.l
  const boardStart = (s) => (s ? lent : videos[HERO_VIDEO]?.n)?.[1] ?? 0
  return (
    <div className="hero-demo">
      <div className="hero-phone">
        <video
          key={slow ? "lent" : "normal"}
          src={videoUrl(slow ? `${HERO_VIDEO}-lent` : HERO_VIDEO)}
          poster={posters[HERO_VIDEO]}
          autoPlay
          muted
          playsInline
          preload="metadata"
          aria-label={t("home.demo.label")}
          // on saute le titre : la boucle commence directement sur l'échiquier
          onLoadedMetadata={(e) => (e.currentTarget.currentTime = boardStart(slow))}
          onEnded={(e) => {
            e.currentTarget.currentTime = boardStart(slow)
            e.currentTarget.play().catch(() => {})
          }}
        />
      </div>
      {lent && (
        <div className="demo-switch" role="group" aria-label={t("lesson.speed")}>
          <button className={!slow ? "active" : ""} onClick={() => setSlow(false)}>×1</button>
          <button className={slow ? "active" : ""} onClick={() => setSlow(true)}>×0,5</button>
        </div>
      )}
    </div>
  )
}

// Badges : petits objectifs pour donner envie de revenir
function Badges({ progress, streak, path }) {
  const seen = path.filter((l) => progress[l.id]?.vu).length
  const mastered = path.filter((l) => progress[l.id]?.reussi).length
  const lvl1 = path.filter((l) => l.niveau === 1)
  const list = [
    { id: "first", icon: "🎬", ok: seen >= 1 },
    { id: "five", icon: "🖐️", ok: seen >= 5 },
    { id: "master", icon: "⭐", ok: mastered >= 1 },
    { id: "streak3", icon: "🔥", ok: streak >= 3 },
    { id: "level1", icon: "🌱", ok: lvl1.every((l) => progress[l.id]?.vu) },
    { id: "ten", icon: "🏅", ok: mastered >= 10 },
    { id: "streak7", icon: "👑", ok: streak >= 7 },
  ]
  return (
    <div className="badges" aria-label={t("home.badges")}>
      {list.map((b) => (
        <span key={b.id} className={`badge ${b.ok ? "ok" : ""}`} title={t(`home.badge.${b.id}`)}>
          <span className="badge-icon">{b.icon}</span>
          <span className="badge-name">{t(`home.badge.${b.id}`)}</span>
        </span>
      ))}
    </div>
  )
}
