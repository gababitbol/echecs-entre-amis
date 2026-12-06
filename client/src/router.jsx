import { useEffect, useLayoutEffect, useState } from "react"

// Mini-routeur : suffisant pour /, /local, /creer, /rejoindre, /partie/…
// Il garde la position de défilement de chaque page : en revenant sur un onglet,
// on retrouve l'endroit où on était (phase 3).
const scrolls = new Map()
if (typeof history !== "undefined" && "scrollRestoration" in history) history.scrollRestoration = "manual"

export function navigate(path, { replace = false } = {}) {
  if (replace) history.replaceState(null, "", path)
  else history.pushState(null, "", path)
  window.dispatchEvent(new PopStateEvent("popstate"))
}

// « /club/ » = « /club » (certains hébergeurs ajoutent la barre finale).
const clean = (p) => (p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p)

export function usePath() {
  const [path, setPath] = useState(() => clean(location.pathname))
  const [, setSearch] = useState(() => location.search) // « /club?offre=… » : même chemin, la page se redessine
  useEffect(() => {
    const onPop = () => { setPath(clean(location.pathname)); setSearch(location.search) }
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [])
  return path
}

// À appeler une fois (App) : remet la page à sa position, quand son contenu est là.
let current = typeof location !== "undefined" ? location.pathname : "/"
let restoring = false
if (typeof window !== "undefined") {
  window.addEventListener("scroll", () => { if (!restoring) scrolls.set(current, window.scrollY) }, { passive: true })
}

export function useScrollRestore(path) {
  useLayoutEffect(() => {
    current = path
    const y = scrolls.get(path) ?? 0
    restoring = true
    let tries = 0
    let id
    const apply = () => {
      window.scrollTo(0, y)
      if (Math.abs(window.scrollY - y) > 2 && tries++ < 20) id = requestAnimationFrame(apply)
      else restoring = false
    }
    apply()
    return () => { cancelAnimationFrame(id); restoring = false }
  }, [path])
}

export function Link({ to, className, children, ...rest }) {
  return (
    <a
      href={to}
      className={className}
      {...rest}
      onClick={(e) => {
        // Cmd/Ctrl/Maj + clic ou clic du milieu : nouvel onglet, comme un vrai lien
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        navigate(to)
      }}
    >
      {children}
    </a>
  )
}
