# RELAIS Claude ⇄ Codex (Fou du Roi)

> **À lire avant de commencer. À mettre à jour avant de s'arrêter.** Claude et Codex ne travaillent jamais en même temps.

## VERROU
<!-- ligne gérée par tools/relais/verrou.mjs : ne pas la reformuler -->
VERROU: LIBRE | depuis 2026-12-07T15:08+02:00 | suivant: Claude

- Prendre le verrou : `node tools/relais/verrou.mjs prendre Claude` (ou `Codex`).
- Si le verrou a **plus de 2 h sans mise à jour**, l'autre peut le prendre (`node tools/relais/verrou.mjs etat` le dit).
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
- Solde réel au 7 déc. 2026 après-midi : **12 653 crédits** (334 dépensés pour les 5 accroches de test), dont **500 en réserve** → **≈ 12 153 utilisables** (≈ 11 leçons à ~1 100). Détail : `CREDITS-HUGO.md`.
- +30 000 attendus le 15 déc. 2026 (report à confirmer). Tâche programmée « fou-du-roi-reprise-voix-15-dec ».

## Tâche en cours
Gros prompt du 7 déc. 2026 : tout est fait, on attend Gabriel.
- ✅ Partie 0 : vidéos du site réparées, `npm run deploy` (vérif 3 vidéos + retour arrière auto).
- ✅ Partie 1 : relais (RELAIS.md, AGENTS.md, CLAUDE.md, tools/relais/, tick 30 min, tâche « Relais : reprise Claude »).
- ✅ Partie 2 : 5 accroches de 6 s (mat de Légal) rendues : `videos/out/accroches/accroche-*.mp4` (code : `videos/src/Accroches.tsx`, compositions `accroche-1…5`). Voix : `videos/public/voices-fou/accroches/`.
- ✅ Partie 3 : barre d'aide (2 visites puis pastille), page Jouer sans roue dentée, fenêtres du bas ami / Fou (avec pendule). En ligne, tests 36/36.

## Reste à faire (dans l'ordre)
1. **Gabriel choisit 2 accroches** parmi les 5 (attendre sa réponse, ne rien publier).
2. Mettre ces 2 accroches dans le modèle (template Remotion : `videos/src/Vivant.tsx` + `tools/build-timeline.mjs`), les adapter à 2 pièges différents.
3. Préparer les 2 vidéos, montrer le planning à Gabriel avant toute programmation Metricool (1-2 par jour).
4. 48 h après publication : comparer le taux de swipe des 3 premières secondes sur Metricool. La gagnante devient le modèle, et la règle va dans MARQUE.md.
5. Seulement après : option B (vidéos v2 Hugo + Fou), dans le budget.

## Notes de relecture
_(Codex ↔ Claude : problèmes vus dans le travail de l'autre.)_

## Journal
- 2026-12-07 14:50 Claude : vidéos réparées + relais mis en place.
- 2026-12-07 Claude : 5 accroches rendues (334 crédits), page Jouer refaite, barre d'aide corrigée, déployé. En attente du choix de Gabriel.
