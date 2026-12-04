import { useEffect, useState } from "react"

// Mini-routeur : suffisant pour /, /local, /creer, /rejoindre, /salle/1234.
export function navigate(path, { replace = false } = {}) {
  if (replace) history.replaceState(null, "", path)
  else history.pushState(null, "", path)
  window.dispatchEvent(new PopStateEvent("popstate"))
}

export function usePath() {
  const [path, setPath] = useState(location.pathname)
  useEffect(() => {
    const onPop = () => setPath(location.pathname)
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [])
  return path
}

export function Link({ to, className, children }) {
  return (
    <a
      href={to}
      className={className}
      onClick={(e) => {
        e.preventDefault()
        navigate(to)
      }}
    >
      {children}
    </a>
  )
}
