# RELAIS Claude ⇄ Codex (Fou du Roi)

> **À lire avant de commencer. À mettre à jour avant de s'arrêter.** Claude et Codex ne travaillent jamais en même temps.

## VERROU
<!-- ligne gérée par tools/relais/verrou.mjs : ne pas la reformuler -->
VERROU: EN COURS : Codex | depuis 2026-12-07T19:26+02:00 | suivant: Claude

- Prendre le verrou : `node tools/relais/verrou.mjs prendre Claude` (ou `Codex`).
- Si le verrou a **plus de 20 min sans mise à jour**, l'autre peut le prendre (`node tools/relais/verrou.mjs etat` le dit).
- Rafraîchir pendant le travail : `node tools/relais/verrou.mjs rafraichir Claude` (au moins toutes les heures).
- Avant de s'arrêter : mettre à jour « Tâche en cours » et « Reste à faire », puis `node tools/relais/verrou.mjs liberer Claude Codex` (le dernier mot = qui doit reprendre).

## Qui fait quoi
- **Claude** travaille sur `refonte-ui`, puis fusionne dans `main` (autorisé) et déploie avec `cd client && npm run deploy` (vérifie 3 vidéos, retour arrière auto si échec).
- **Codex** travaille **uniquement sur la branche `relais-codex`**, dans le dossier `/Users/gabrielabitbol/VS/echecs-relais` (lancé par `tools/relais/codex.sh`, modèle gpt-6-astra via le runner claudex). Codex **construit** (pas seulement relire). Il commit sur `relais-codex`, ne pousse pas, ne déploie pas, ne fusionne pas.
- **Quand Claude revient** : il relit le travail de Codex (`git diff main...relais-codex`), lance les tests, fusionne dans `main` si tout est bon, déploie.
- **Codex relit aussi ce que Claude a fait** : au début de son tour, `git log -5 main` et signaler les problèmes dans « Notes de relecture » ci-dessous.
- **Claude atteint sa limite** : il met ce fichier à jour, libère le verrou avec `suivant: Codex`, et lance `tools/relais/codex.sh`. S'il est coupé avant, le verrou devient périmé après 2 h et le Mac lance Codex tout seul (tâche `tools/relais/tick.sh`, toutes les 30 min).
- **Codex atteint la sienne** : `codex.sh` libère le verrou avec `suivant: Claude`. La tâche programmée « Relais : reprise Claude » (toutes les 2 h) voit ça et reprend.

## Règles et interdits (les mêmes pour les deux)
- **Ne rien acheter.** Jamais. Ni chez ElevenLabs, ni ailleurs.
- **Ne rien changer sur Metricool, Stripe, Cloudflare ou un compte sans l'OK de Gabriel** (Codex : jamais du tout).
- **Budget ElevenLabs** : ne jamais descendre sous 500 crédits de réserve. Codex n'utilise pas ElevenLabs.
- Ne pas lire les fichiers d'identifiants. `~/.config/fou-du-roi/r2.env` sert seulement à un script, jamais affiché. Pas de `vercel env ls`.
- Ne jamais envoyer d'infos privées (e-mail…) à un service extérieur.
- Ne supprimer aucun fichier.
- Le logo reste doré.
- Rien en ligne sans tests verts (`cd audit/tools && npm test`, 36/36) et vérif iPhone 390 px. Si ça casse : retour arrière + prévenir.
- Vidéos : le Fou dès l'image 0 (accroche), au moins une fois au milieu, et à la fin (MARQUE.md).
- **Ne PAS lancer la production des vidéos (option B)** avant que Gabriel ait choisi la nouvelle accroche des 4 premières secondes.
- Rapports courts, en français simple.

## Budget ElevenLabs
- Solde au 7 déc. 2026, 19 h 20 : **≈ 10 367 crédits** (−1 674 : voix Hugo Fried Liver 897 + Blackburne 777) ; avant : ≈ 12 040 crédits (334 pour les 5 accroches, 170 + 158 pour la transition v7, 284 pour les voix de la banque d'accroches), dont **500 en réserve** → **≈ 11 540 utilisables** (≈ 11 leçons à ~1 100). Détail : `CREDITS-HUGO.md`.
- +30 000 attendus le 15 déc. 2026 (report à confirmer). Tâche programmée « fou-du-roi-reprise-voix-15-dec ».

## Tâche en cours
- ▶ Production option B (Claude) : Fried Liver rendu (`videos/out/option-b/fried-liver-short.mp4`, accroche « Coup interdit »), Blackburne en rendu (`videos/out/option-b/piege-de-blackburne-short.mp4`, accroche « Le Fou provoque »).
- Reste sur cette tâche : 1) vérifier les 2 vidéos (`python3 videos/tools/verif-textes.py "<id>-short:0-179"` + planche d'images 0,1 / 1 / 2,5 / 4 / 6 / 7 / 8 / 9 s) ; 2) les envoyer à Gabriel ; 3) lui montrer le planning Metricool du 9 et 10 déc. 18 h (Claude seulement, rien programmer sans son OK).
- Codex peut faire le 1) (vérifications, dans `videos/out/codex/`), pas le 2) ni le 3).

## Reste à faire (dans l'ordre)
1. Attendre l'OK de Gabriel sur les 2 vidéos, la durée (77-81 s contre 69 s pour Légal) et `PLANNING-OPTION-B.md` (textes, doublon de défis à 10 h les 9 et 10 déc.).
2. Après son OK : héberger (R2 via script), remplacer les brouillons 457410459 (9 déc. 18 h) et 457410478 (10 déc. 18 h), ajouter les lignes au tableau ci-dessous.
3. 48 h après chaque publication (11 et 12 déc. 18 h) : noter le taux de swipe des 3 premières secondes (Metricool).
4. Les autres leçons (Stafford, Englund, Kieninger, puis l'ordre des brouillons), accroche par la rotation, ≈ 800-900 crédits Hugo par leçon (voix en un seul long texte, eleven_v3, puis `hugo_split.py`), 500 crédits de réserve.
5. Petit défaut à corriger un jour : dans « Le Fou provoque », la tête du Fou touche un peu la question du haut (4 à 7 s).

## Banque d'accroches (rotation + suivi)
- 8 accroches de 6 s (`videos/src/Accroches.tsx`), validées par Gabriel le 7 déc. 2026, dans l'ordre de priorité : Le coup interdit, Le Fou provoque, Devine !, STOP !, La fin d'abord, Le piège en 1 image, Chrono, Le Fou contre toi. (Avant / Après retirée : échiquiers trop petits sur téléphone.)
- Textes du bas toujours dans la bande opaque sous le plateau ; `videos/tools/verif-textes.py` vérifie « pas hors écran » ET « pas sur l'échiquier ».
- Choix automatique à la fabrication (`build-timeline.mjs --short`) : jamais la même deux vidéos de suite, chacune au plus 1 fois sur 5 ; Le Fou contre toi et Le Fou provoque jamais à moins de 5 vidéos d'écart. Historique : `videos/accroches-historique.json`.
- **À chaque vidéo publiée** : ajouter une ligne ci-dessous ; 48 h après, noter le taux de swipe des 3 premières secondes (Metricool, en %).
- **Chaque lundi** : `node videos/tools/accroches-classement.mjs` → classement envoyé à Gabriel ; on garde les meilleures, on remplace les plus mauvaises (avec son OK).

| Date | Vidéo | Accroche | Swipe 3 s (48 h) |
|---|---|---|---|

## Notes de relecture
_(Codex ↔ Claude : problèmes vus dans le travail de l'autre.)_
- 7 déc. 19 h Claude : pas de branche `relais-codex`, rien à relire. Modifs non commitées trouvées dans `tools/relais/` (codex.sh, tick.sh, verrou.mjs) : laissées telles quelles, pas de moi.

## Journal
- 2026-12-07 14:50 Claude : vidéos réparées + relais mis en place.
- 2026-12-07 Claude : 5 accroches rendues (334 crédits), page Jouer refaite, barre d'aide corrigée, déployé. En attente du choix de Gabriel.
- 2026-12-07 Claude : Gabriel garde STOP ! et La fin d'abord ; modèle v7 fait, option B lancée.
- 2026-12-07 Claude : transition v2 (vinyle, « On rembobine ! », musique qui freine, Fou de La fin d'abord ne cache plus le texte). En attente de l'OK de Gabriel.
- 2026-12-07 Claude : transition en 3 temps + banque de 9 accroches avec rotation (284 crédits). En attente de l'OK de Gabriel.
- 2026-12-07 Claude : banque validée (Avant / Après retirée, textes du bas sous le plateau + contrôle, écart Fou contre toi / provoque, ordre de priorité). Production lancée dans une session à part.
- 2026-12-07 19 h 25 Claude (reprise auto) : option B Fried Liver + Blackburne faits (1 674 crédits), envoyés à Gabriel avec le planning ; commit 173a608 sur refonte-ui (pas fusionné : tests 36/36 non lancés, serveurs de preview refusés ; rien du site n'a changé). En attente de Gabriel.
  - Voix : 2 longs textes Hugo (eleven_v3, voix 3Tp5mYhT9wrfnry9pzvV, flux ElevenLabs aiZy3XTnKyghx5DgtG4B) → 897 + 777 = 1 674 crédits ; découpés par `hugo_split.py` dans `public/voices-hugo/{fried-liver,piege-de-blackburne}/pas-*` ; brut gardé dans `videos/voix-hugo-brut/`.
  - Rendus : `videos/out/option-b/fried-liver-short.mp4` (81 s, Le coup interdit) et `piege-de-blackburne-short.mp4` (77 s, Le Fou provoque) ; `verif-textes.py` OK pour les deux ; planches regardées (Fou au début, au milieu et à la fin).
  - Problèmes : vidéos plus longues que Légal (69 s) ; dans Le Fou provoque, la tête du Fou touche la question (4-7 s) ; doublon de défis à 10 h les 9 et 10 déc. ; tests 36/36 non lancés (serveurs de preview refusés).
- 2026-12-07 19 h 30 Claude : relais réparé et testé (coupure simulée → tâche du Mac → Codex lancé, il a repris « vérifier Fried Liver et Blackburne »). Raccourci Bureau « Parler à Codex » créé.
