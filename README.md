# Échecs entre amis

Salles d'échecs en ligne avec un code à 4 chiffres, sans compte. Plan complet : [PLAN.md](PLAN.md).

## Lancer en local

```bash
npm --prefix client install && npm --prefix server install
npm run dev
```

Ouvre http://localhost:5180 (le serveur des salles démarre tout seul sur le port 3001).

## Mise en ligne (Render, plan gratuit)

`render.yaml` décrit le service : `npm run build` puis `npm start`.
Le serveur Node sert le site construit (`client/dist`) et gère les salles.

Licence : GPL-3.0-or-later (Stockfish sera intégré plus tard).
