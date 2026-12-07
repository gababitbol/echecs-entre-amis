// Déploiement sûr : `npm run deploy` (depuis client/).
// 1. note la version en ligne actuelle ;
// 2. déploie en production ;
// 3. vérifie le vrai lien : pages, adresse des vidéos dans le code, 3 vidéos différentes qui répondent ;
// 4. si un seul contrôle échoue : retour automatique à la version d'avant (vercel rollback).
import { execSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

const SITE = "https://fou-du-roi.vercel.app"
const BASE = "https://github.com/gababitbol/echecs-entre-amis/releases/download/videos-v1"
const BASE2 = "https://github.com/gababitbol/echecs-entre-amis/releases/download/videos-v2"
const PAGES = ["/", "/jouer", "/rejoindre", "/ceintures", "/carnet", "/moi", "/club"]
const sh = (c) => execSync(c, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })
const shAll = (c) => { try { return sh(c + " 2>&1") } catch (e) { return String(e.stdout || "") + String(e.stderr || "") } }

// 3 vidéos différentes, prises dans les leçons (la 1re, une du milieu, la dernière).
function troisVideos() {
  const dir = path.join(import.meta.dirname, "..", "src", "lessons")
  const ids = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => f.replace(/\.json$/, "")).sort()
  const v2 = new Set(JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "..", "src", "videos-v2.json"), "utf8")))
  return [ids[0], ids[Math.floor(ids.length / 2)], ids[ids.length - 1]].map((id) => `${v2.has(id) ? BASE2 : BASE}/${id}.mp4`)
}

async function verifier() {
  const ko = []
  for (const p of PAGES) {
    const r = await fetch(SITE + p, { redirect: "follow" })
    if (r.status !== 200) ko.push(`page ${p} : ${r.status}`)
  }
  const html = await (await fetch(SITE + "/app")).text()
  const js = html.match(/assets\/index[^"]*\.js/)?.[0]
  const code = js ? await (await fetch(`${SITE}/${js}`)).text() : ""
  if (!code.includes(BASE)) ko.push("l'adresse des vidéos (VITE_VIDEO_BASE) manque dans le code en ligne")
  for (const u of troisVideos()) {
    const r = await fetch(u, { headers: { Range: "bytes=0-1023" }, redirect: "follow" })
    if (r.status !== 206 && r.status !== 200) ko.push(`vidéo ${u.split("/").pop()} : ${r.status}`)
  }
  return ko
}

const avant = shAll(`vercel inspect ${SITE.replace("https://", "")}`).match(/url\s+(https:\/\/\S+)/)?.[1]
if (!avant) { console.error("Impossible de lire la version en ligne actuelle : déploiement annulé."); process.exit(1) }
console.log("Version en ligne avant :", avant)

const sortie = shAll(`vercel deploy --prod --yes --build-env VITE_VIDEO_BASE=${BASE} --build-env VITE_VIDEO_BASE_V2=${BASE2}`)
if (!/Production: https:\/\/\S+/.test(sortie) && !/Aliased/.test(sortie)) {
  console.error(sortie)
  console.error("Le déploiement a échoué : rien n'a changé en ligne.")
  process.exit(1)
}
console.log("Déployé. Vérification du vrai lien…")
await new Promise((r) => setTimeout(r, 5000))

let ko = await verifier()
if (ko.length) { await new Promise((r) => setTimeout(r, 15000)); ko = await verifier() }
if (ko.length) {
  console.error("ÉCHEC :\n- " + ko.join("\n- "))
  console.error("Retour à la version d'avant :", avant)
  console.error(shAll(`vercel rollback ${avant} --yes`))
  process.exit(1)
}
console.log("OK : pages en ligne, 3 vidéos qui répondent.")
