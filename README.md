# Fou du Roi · L'école d'échecs en vidéo

Apprendre les échecs en 1 minute par jour : des vidéos courtes en motion design (pièges, mats rapides,
parties de légende), une version lente ×0,5, puis on rejoue soi-même les coups. Et on joue avec ses amis
grâce à des salles à code à 4 chiffres, sans compte. Plan de départ : [PLAN.md](PLAN.md).

## Lancer en local

```bash
npm --prefix client install && npm --prefix server install
npm run dev
```

Ouvre http://localhost:5180 (le serveur des salles démarre tout seul sur le port 3001).

## Ce qu'il y a dedans

- `client/` : le site (Vite + React). Accueil « école », défi du jour, parcours par niveau, leçons, salles.
- `client/src/lessons/*.json` : les 42 leçons. `npm run verifier` vérifie chaque coup et chaque mat.
- `client/public/brand/` : logo, icônes, image de partage.
- `server/` : le serveur des salles (Express + socket.io). Il sert aussi le site construit.
- `videos/` : la fabrique de vidéos (Remotion). Voir ci-dessous.

## Fabriquer les vidéos

Tout est gratuit : voix Microsoft via `edge-tts` (voix « Rémy »), musique faite maison, rendu Remotion.

```bash
cd videos
python3 tools/tts.py <id>                # voix de la leçon (mp3 + minutage de chaque mot)
node tools/make-short-lines.mjs && python3 tools/tts_lines.py scripts/short-lines.json   # accroches
node tools/build-timeline.mjs <id>        # vidéo de leçon
node tools/build-timeline.mjs <id> --lent # version ×0,5 (coups lents, voix normale)
node tools/build-timeline.mjs <id> --short  # vidéo courte TikTok / Reels / Shorts
node tools/render-all.mjs --site          # vidéos du site (720p) dans client/public/videos
node tools/render-all.mjs --shorts        # vidéos courtes (1080×1920) dans videos/out/shorts
node tools/export-site.mjs                # liste des vidéos + vignettes pour le site
node tools/make-posts.mjs                 # textes de publication (videos/out/posts.json)
```

Les vidéos ne sont pas dans git (trop lourdes). En ligne, le site les lit depuis une Release GitHub :
construire avec `VITE_VIDEO_BASE=https://github.com/gababitbol/echecs-entre-amis/releases/download/videos-v1`.

## Mise en ligne (Render, plan gratuit)

`render.yaml` décrit le service : `npm run build` puis `npm start`.
Le serveur Node sert le site construit (`client/dist`) et gère les salles.

Licence : GPL-3.0-or-later.
