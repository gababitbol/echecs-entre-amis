// Référencement Google : après le build, une vraie page HTML pour chaque adresse importante
// (titre, description, lien canonique, image de partage, données structurées et le texte
// de la leçon déjà dans la page). Google lit tout sans attendre le JavaScript ;
// les visiteurs, eux, voient l'appli normale qui remplace ce contenu au chargement.
// Écrit aussi sitemap.xml (avec les vidéos) et robots.txt. Ne fait rien sans SITE_URL.
import fs from "node:fs"
import path from "node:path"

const SITE = (process.env.SITE_URL || "").replace(/\/$/, "")
const VIDEO_BASE = (process.env.VITE_VIDEO_BASE || "").replace(/\/$/, "")
const dist = path.resolve("dist")
if (!fs.existsSync(dist)) process.exit(0)

const template = fs.readFileSync(path.join(dist, "index.html"), "utf8")
// Coquille vide pour les adresses non pré-rendues (parties, révisions…) : jamais indexée.
// Toujours écrite, même sans SITE_URL : c'est la cible des réécritures de vercel.json.
fs.writeFileSync(path.join(dist, "app.html"), template.replace("</head>", '    <meta name="robots" content="noindex" />\n  </head>'))
if (!SITE) process.exit(0)
const videos = JSON.parse(fs.readFileSync("src/videos.json", "utf8"))
const posters = JSON.parse(fs.readFileSync("src/posters.json", "utf8"))
const lessons = fs
  .readdirSync("src/lessons")
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(fs.readFileSync(path.join("src/lessons", f), "utf8")))
  .sort((a, b) => a.ordre - b.ordre)

const PUBLISHED = "2026-12-06"
const CAT = { "mat-rapide": "Mat rapide", piege: "Piège d'ouverture", "partie-celebre": "Partie célèbre" }
const LEVEL = { 1: "Débutant", 2: "Intermédiaire", 3: "Avancé" }
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const cut = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…`)
// Notation française : R roi, D dame, T tour, F fou, C cavalier
const fr = (san) => san.replace(/[KQRBN]/g, (p) => ({ K: "R", Q: "D", R: "T", B: "F", N: "C" })[p])
const iso = (sec) => `PT${Math.floor(sec / 60)}M${Math.round(sec % 60)}S`

function page({ route, title, description, image, body, jsonld = [], noindex = false, preload }) {
  const url = `${SITE}${route}`
  const img = image ? `${SITE}${image}` : `${SITE}/brand/og.png`
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(description)}" />`)
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(title)}" />`)
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(description)}" />`)
    .replace(/<meta property="og:image"[^>]*>/, `<meta property="og:image" content="${esc(img)}" />`)
  const head = [
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    noindex ? `<meta name="robots" content="noindex" />` : "",
    preload ? `<link rel="preload" as="image" href="${esc(preload)}" fetchpriority="high" />` : "",
    ...jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`),
  ].join("\n    ")
  html = html.replace("</head>", `    ${head}\n  </head>`)
  html = html.replace('<div id="root"></div>', `<div id="root"><div class="seo">${body}</div></div>`)
  const file = route === "/" ? "index.html" : `${route.slice(1)}.html`
  fs.mkdirSync(path.dirname(path.join(dist, file)), { recursive: true })
  fs.writeFileSync(path.join(dist, file), html)
}

const nav = `<nav><a href="/">Vidéos</a> · <a href="/lecons">Toutes les leçons</a> · <a href="/jouer">Jouer avec un ami</a> · <a href="/robot">Jouer contre l'ordinateur</a> · <a href="/club">Tarifs</a></nav>`
const lessonLinks = (list) => `<ul>${list.map((l) => `<li><a href="/ecole/${l.id}">${esc(l.nom)}</a> : ${esc(l.accroche)} (${esc(CAT[l.categorie] ?? "Leçon")}, ${esc(l.ouverture)})</li>`).join("")}</ul>`
const org = { "@type": "Organization", name: "Fou du Roi", url: SITE, logo: `${SITE}/brand/icon-512.png`, sameAs: ["https://www.tiktok.com/@fouduroi.echecs", "https://www.instagram.com/fouduroi.echecs"] }

// Accueil
// La 1re vidéo du fil (nouveau visiteur) : son affiche arrive avant tout le reste (LCP).
const firstFeed = lessons.find((l) => videos[l.id] && posters[l.id])
page({
  route: "/",
  preload: firstFeed && posters[firstFeed.id],
  title: "Fou du Roi · Apprendre les échecs en vidéo, 1 minute par jour",
  description: "Apprends les échecs en vidéos d'une minute : pièges d'ouverture, mats rapides et parties de légende, puis rejoue le coup toi-même. Gratuit. Joue aussi avec tes amis ou contre l'ordinateur.",
  body: `<h1>Apprendre les échecs en vidéo, 1 minute par jour</h1>
<p>Fou du Roi, c'est l'école d'échecs en vidéos courtes. Chaque leçon dure une minute : un piège d'ouverture, un mat rapide ou une partie de légende. Au bon moment, la vidéo s'arrête et c'est à toi de trouver le coup gagnant sur l'échiquier.</p>
${nav}
<h2>Les leçons</h2>${lessonLinks(lessons)}`,
  jsonld: [
    { "@context": "https://schema.org", "@type": "WebSite", name: "Fou du Roi", url: SITE, inLanguage: "fr" },
    { "@context": "https://schema.org", ...org },
  ],
})

// Toutes les leçons
page({
  route: "/lecons",
  title: "Toutes les leçons d'échecs en vidéo | Fou du Roi",
  description: `${lessons.length} leçons d'échecs en vidéo : pièges d'ouverture, mats rapides et parties célèbres expliqués en une minute, du débutant au joueur de club.`,
  body: `<h1>Toutes les leçons d'échecs</h1>${nav}${Object.entries(CAT).map(([c, name]) => `<h2>${esc(name)}s</h2>${lessonLinks(lessons.filter((l) => l.categorie === c))}`).join("")}`,
  jsonld: [{ "@context": "https://schema.org", "@type": "ItemList", itemListElement: lessons.map((l, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/ecole/${l.id}`, name: l.nom })) }],
})

// Une page par leçon
for (const l of lessons) {
  const v = videos[l.id]
  const poster = posters[l.id]
  const title = `${l.nom} : ${l.accroche} | Fou du Roi`
  const description = cut(`${l.nom} (${l.ouverture}) expliqué en vidéo d'une minute. ${l.idee}`, 158)
  const moves = l.coups.map((san, i) => `${i % 2 === 0 ? `${i / 2 + 1}. ` : ""}${fr(san)}`).join(" ")
  const steps = Object.entries(l.explications ?? {}).map(([i, t]) => {
    const n = Number(i)
    return `<li><strong>${Math.floor(n / 2) + 1}${n % 2 ? "…" : "."} ${esc(fr(l.coups[n] ?? ""))}</strong> : ${esc(t)}</li>`
  }).join("")
  const related = lessons.filter((x) => x.id !== l.id && x.categorie === l.categorie).slice(0, 4)
  const jsonld = [
    {
      "@context": "https://schema.org",
      "@type": "LearningResource",
      name: l.nom,
      description: l.idee,
      inLanguage: "fr",
      learningResourceType: "Leçon vidéo",
      educationalLevel: LEVEL[l.niveau] ?? "Débutant",
      about: { "@type": "Thing", name: "Échecs" },
      provider: org,
      url: `${SITE}/ecole/${l.id}`,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Leçons", item: `${SITE}/lecons` },
        { "@type": "ListItem", position: 2, name: l.nom, item: `${SITE}/ecole/${l.id}` },
      ],
    },
  ]
  if (v && poster) {
    jsonld.push({
      "@context": "https://schema.org",
      "@type": "VideoObject",
      name: `${l.nom} : ${l.accroche}`,
      description: l.idee,
      thumbnailUrl: [`${SITE}${poster}`],
      uploadDate: `${PUBLISHED}T12:00:00+02:00`,
      duration: iso(v.d ?? 60),
      inLanguage: "fr",
      ...(VIDEO_BASE ? { contentUrl: `${VIDEO_BASE}/${l.id}.mp4` } : {}),
      embedUrl: `${SITE}/ecole/${l.id}`,
      publisher: org,
    })
  }
  page({
    route: `/ecole/${l.id}`,
    title,
    description,
    image: poster,
    jsonld,
    body: `<p><a href="/lecons">Leçons</a> › ${esc(l.nom)}</p>
<h1>${esc(l.nom)} : ${esc(l.accroche)}</h1>
<p>${esc(CAT[l.categorie] ?? "Leçon")} · ${esc(l.ouverture)} · Niveau ${esc(LEVEL[l.niveau] ?? "débutant").toLowerCase()} · Tu joues les ${esc(l.couleur)}</p>
${poster ? `<img src="${esc(poster)}" alt="${esc(`${l.nom} : position finale sur l'échiquier`)}" width="720" height="1280" />` : ""}
<h2>L'idée</h2><p>${esc(l.idee)}</p>
<h2>Les coups</h2><p>${esc(moves)}</p>
${steps ? `<h2>Coup par coup</h2><ol>${steps}</ol>` : ""}
${l.conclusion ? `<h2>À retenir</h2><p>${esc(l.conclusion)}</p>` : ""}
${l.defense ? `<h2>Comment ne pas tomber dedans</h2><p>${esc(l.defense)}</p>` : ""}
${related.length ? `<h2>Autres leçons</h2>${lessonLinks(related)}` : ""}
${nav}`,
  })
}

// Pages simples
const simple = [
  ["/jouer", "Jouer aux échecs avec un ami en ligne, sans compte | Fou du Roi", "Crée une salle en un tap, envoie le code ou le lien WhatsApp à ton ami, et jouez aux échecs en ligne avec une horloge. Gratuit et sans inscription.", "Jouer aux échecs avec un ami", "Crée une salle privée en un tap, envoie le code à 4 chiffres ou le lien à ton ami, et jouez tout de suite. Avec horloge, tchat et revanche."],
  ["/robot", "Jouer aux échecs contre l'ordinateur, 5 niveaux | Fou du Roi", "Joue aux échecs contre le Fou, du niveau endormi (débutant) au niveau diabolique. Indices et retour en arrière pour progresser. Gratuit.", "Jouer aux échecs contre l'ordinateur", "Affronte le Fou à 5 niveaux, du Fou endormi au Fou diabolique. Demande un indice, annule ton coup et bats chaque niveau pour débloquer le suivant."],
  ["/club", "Tarifs Fou du Roi : Élève, Club et Maître", "Apprends les échecs en vidéo sans limite. Élève 3,99 € par mois, Club 4,99 € par mois avec 7 jours d'essai gratuit, Maître 9,99 € par mois. Annulable en 1 clic.", "Choisis ta formule", "Élève : toutes les vidéos et toutes les leçons, 3,99 € par mois ou 39 € par an. Club : en plus les ceintures avec examens et les 5 niveaux du Fou, 4,99 € par mois ou 49 € par an, 7 jours d'essai gratuit. Maître : en plus l'analyse de tes parties et les explications du Fou, 9,99 € par mois ou 99 € par an. Sans pub, annulable en 1 clic."],
]
for (const [route, title, description, h1, text] of simple) page({ route, title, description, body: `<h1>${esc(h1)}</h1><p>${esc(text)}</p>${nav}` })

// Pages privées : jamais dans Google
for (const route of ["/compte", "/carnet", "/moi", "/moi/paiements", "/club/paiement"]) {
  page({ route, title: "Fou du Roi", description: "L'école d'échecs en vidéo.", body: nav, noindex: true })
}

// Plan du site, avec les vidéos
const urls = ["/", "/lecons", "/jouer", "/robot", "/club", ...lessons.map((l) => `/ecole/${l.id}`)]
const videoTag = (l) => {
  const v = videos[l.id]
  if (!v || !posters[l.id] || !VIDEO_BASE) return ""
  return `<video:video><video:thumbnail_loc>${SITE}${posters[l.id]}</video:thumbnail_loc><video:title>${esc(l.nom)} : ${esc(l.accroche)}</video:title><video:description>${esc(cut(l.idee, 300))}</video:description><video:content_loc>${esc(`${VIDEO_BASE}/${l.id}.mp4`)}</video:content_loc><video:duration>${Math.round(v.d ?? 60)}</video:duration><video:publication_date>${PUBLISHED}</video:publication_date></video:video>`
}
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
${urls.map((u) => {
  const l = u.startsWith("/ecole/") && lessons.find((x) => `/ecole/${x.id}` === u)
  return `  <url><loc>${SITE}${u}</loc><lastmod>${PUBLISHED}</lastmod>${l ? videoTag(l) : ""}</url>`
}).join("\n")}
</urlset>
`
fs.writeFileSync(path.join(dist, "sitemap.xml"), xml)
fs.writeFileSync(path.join(dist, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /partie/\nDisallow: /compte\nDisallow: /club/paiement\nSitemap: ${SITE}/sitemap.xml\n`)
console.log(`SEO : ${urls.length} pages dans le plan du site, ${lessons.length} pages de leçon pré-rendues`)
