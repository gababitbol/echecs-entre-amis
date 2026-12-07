# Fou du Roi : consignes pour Claude

**Avant de commencer : lis `RELAIS.md`** (verrou, tâche en cours, reste à faire, règles, budget ElevenLabs).
- Prends le verrou : `node tools/relais/verrou.mjs prendre Claude`. Rafraîchis-le au moins toutes les heures.
- Si la branche `relais-codex` a du nouveau : relis `git diff main...relais-codex`, lance les tests, fusionne dans `main` si tout est vert.
- Avant de t'arrêter (ou si ta limite approche) : mets RELAIS.md à jour, `node tools/relais/verrou.mjs liberer Claude Codex`, puis lance `tools/relais/codex.sh` en arrière-plan.
- Déploiement : `cd client && npm run deploy` (vérifie 3 vidéos, retour arrière automatique si échec).
