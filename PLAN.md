# PLAN — Jeu d'échecs : salles entre amis + école d'ouvertures

> Ce fichier décrit tout le projet. Lis-le en entier avant de coder.
> Construis ensuite **une partie à la fois** (voir « Ordre de construction » en bas)
> et fais-moi tester chaque partie avant de passer à la suivante.

## 1. L'idée en 2 phrases

1. **Salles** : je crée une salle, un code à 4 chiffres s'affiche (ex. `4821`), mon ami tape le code et on joue ensemble en ligne. Pas de compte, pas d'email.
2. **École d'ouvertures** : de vraies leçons sur des ouvertures sérieuses et leurs pièges. On comprend l'idée, on joue les coups soi-même, l'ordi corrige et fait répéter les lignes ratées.

## 2. Ce qu'on ne fait PAS (pour rester simple)

- Pas de comptes, pas d'email, pas de mot de passe.
- Pas de base de données (tout tient en mémoire sur le serveur + localStorage dans le navigateur).
- Pas de classement Elo, pas de recherche d'adversaire au hasard (peut-être plus tard).

## 3. Technique

| Partie | Outil | Pourquoi |
|---|---|---|
| Interface | Vite + React | rapide et simple |
| Plateau | `react-chessboard` (licence MIT) | glisser-déposer, flèches, cases colorées |
| Règles | `chess.js` | coups légaux, échec, mat, pat, nulle |
| Temps réel | Node.js + Express + `socket.io` | les coups passent instantanément |
| Moteur | `stockfish` (npm, version WASM) dans un Web Worker | corriger les leçons, jouer contre l'ordi |
| Hébergement | Render ou Railway (un seul service) | le serveur Node sert aussi le site |

Structure du dossier :

```
/client      → site React (Vite)
  /src/lessons/*.json   → contenu des leçons
/server      → Node + socket.io
/scripts     → script de vérification des leçons
PLAN.md
```

Un seul `npm run build` construit le client ; le serveur Node sert les fichiers de `/client/dist` ET gère les salles. Une seule URL, un seul déploiement.

> Licence : Stockfish est sous GPL. Le projet sera donc publié en open source (dépôt GitHub public) pour respecter la licence.

## 4. Partie A — Les salles

### Parcours utilisateur

1. Page d'accueil : 3 gros boutons → **Créer une salle**, **Rejoindre**, **École d'ouvertures**.
2. **Créer** : je choisis le temps (3+2, 5+0, 10+0, sans horloge) et ma couleur (blancs / noirs / au hasard). Un code à 4 chiffres s'affiche en grand + bouton « Copier le lien » (`/salle/4821`).
3. **Rejoindre** : je tape le code (ou j'ouvre le lien). J'entre dans la partie.
4. Si 2 joueurs sont déjà là, les suivants entrent en **spectateurs**.

### Règles côté serveur (très important)

- **Le serveur est le seul juge.** Il garde sa propre instance `chess.js` par salle et vérifie chaque coup. Un coup illégal ou joué hors de son tour est refusé.
- **Les horloges sont calculées sur le serveur** (avec `Date.now()`), jamais sur le navigateur. Le client affiche seulement le temps reçu et le fait défiler localement entre deux mises à jour.
- Code de salle : 4 chiffres aléatoires, jamais deux salles actives avec le même code.
- Une salle est supprimée après 30 min sans activité.

### Reconnexion

- À la première visite, le navigateur génère un `playerToken` aléatoire (stocké dans localStorage).
- Si un joueur recharge la page ou perd le réseau, il revient avec le même token → il retrouve sa place et sa couleur.
- Pendant une déconnexion, son horloge continue de tourner. Après 60 s d'absence, l'adversaire peut réclamer la victoire.

### Événements socket.io

| Client → serveur | Serveur → client |
|---|---|
| `room:create {time, increment, color}` | `room:created {code}` |
| `room:join {code, playerToken}` | `room:state {fen, pgn, players, clocks, turn, status}` |
| `move {from, to, promotion}` | `move:accepted` / `move:rejected {reason}` |
| `resign` | `game:over {result, reason}` |
| `draw:offer` / `draw:accept` / `draw:decline` | `draw:offered` |
| `rematch:offer` / `rematch:accept` | `rematch:start` (couleurs inversées) |
| `chat {text}` (200 caractères max) | `chat {from, text}` |

### Pendant la partie

- Plateau orienté selon ma couleur.
- Dernier coup surligné, cases possibles affichées quand je clique une pièce.
- Promotion : petite fenêtre pour choisir la pièce.
- Liste des coups à côté (sous le plateau sur mobile).
- Sons : coup, prise, échec, fin de partie.
- Fin de partie : mat, abandon, temps écoulé, pat, nulle acceptée, répétition, 50 coups, matériel insuffisant.
- Bouton **Analyser la partie** à la fin → ouvre la partie dans le mode analyse (voir partie C).

## 5. Partie B — L'école d'ouvertures

### Format d'une leçon (`/client/src/lessons/italienne.json`)

```json
{
  "id": "italienne",
  "nom": "Partie italienne",
  "couleur": "blancs",
  "niveau": 1,
  "idee": "Développer vite les pièces, viser la case f7 (la plus faible des noirs) et roquer tôt.",
  "lignes": [
    {
      "id": "giuoco-piano",
      "titre": "Ligne principale",
      "coups": ["e4","e5","Nf3","Nc6","Bc4","Bc5","c3","Nf6","d4","exd4","cxd4","Bb4+","Bd2"],
      "explications": {
        "4": "Le fou vise f7, le point faible des noirs.",
        "6": "c3 prépare d4 pour prendre tout le centre."
      }
    }
  ],
  "pieges": [
    {
      "id": "fried-liver",
      "titre": "Le Fried Liver",
      "coups": ["e4","e5","Nf3","Nc6","Bc4","Nf6","Ng5","d5","exd5","Nxd5","Nxf7","Kxf7","Qf3+","Ke6","Nc3"],
      "explication": "Si les noirs reprennent en d5 avec le cavalier, on sacrifie le cavalier en f7 et leur roi se retrouve au milieu du plateau.",
      "bonne_defense": "Au 5e coup, les noirs doivent jouer Na5 au lieu de Nxd5."
    }
  ]
}
```

(`explications` : la clé est l'index du demi-coup dans la liste `coups`, en partant de 0.)

### Déroulé d'une leçon

1. **L'idée** : 2-3 phrases + flèches sur le plateau qui montrent le plan.
2. **Démonstration** : les coups se jouent un par un avec l'explication sous le plateau (boutons ◀ ▶).
3. **À toi** : je joue les coups de ma couleur, l'ordi joue ceux de l'adversaire.
   - Bon coup → case verte, on continue.
   - Mauvais coup → le coup est annulé. Stockfish montre en 1 phrase pourquoi c'est moins bon (« tu perds un pion », « ton roi reste au centre »…) et une flèche indique le bon coup.
4. **Pièges** : l'ordi joue volontairement l'erreur de l'adversaire, à moi de trouver la punition.
5. **Répétition** : les lignes ratées reviennent plus souvent (système de boîtes de Leitner, progression stockée dans localStorage). Barre de progression par ouverture.

### Programme de départ (8 leçons)

| Leçon | Couleur | Contenu |
|---|---|---|
| Partie italienne | Blancs | Ligne principale + piège Fried Liver |
| Système de Londres | Blancs | `d4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Nc6 Nbd2 Bd6 Bg3` |
| Caro-Kann | Noirs | Variante d'avance `e4 c6 d4 d5 e5 Bf5` + variante classique `Nc3 dxe4 Nxe4 Bf5` |
| Gambit Stafford | Noirs | `e4 e5 Nf3 Nf6 Nxe5 Nc6 Nxc6 dxc6` + piège `d3 Bc5 Bg5?? Nxe4! Bxd8 Bxf2+ Ke2 Bg4#` |
| Mat du berger | Les deux | `e4 e5 Bc4 Nc6 Qh5 Nf6?? Qxf7#` + la bonne défense `g6` |
| Mat de Légal | Blancs | `e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6? Nxe5! Bxd1?? Bxf7+ Ke7 Nd5#` |
| Piège de Blackburne | Noirs | `e4 e5 Nf3 Nc6 Bc4 Nd4 Nxe5? Qg5 Nxf7?? Qxg2 Rf1 Qxe4+ Be2 Nf3#` |
| Les principes | Les deux | Centre, développement, roque, ne pas sortir la dame trop tôt |

Le ton des explications : phrases courtes, mots simples, comme un bon prof qui parle à un ado. Langue : français d'abord, prévoir les textes dans un fichier de traduction pour ajouter l'hébreu (avec affichage de droite à gauche) plus tard.

### Vérification obligatoire du contenu

Script `scripts/verifier-lecons.js`, lancé avec `npm run verifier` :

1. Rejoue chaque ligne avec `chess.js` → erreur si un coup est illégal.
2. Pour les pièges qui finissent par un mat, vérifie que la position finale est bien un mat.
3. Fait évaluer chaque position par Stockfish (profondeur 18) et signale tout coup « recommandé » qui perd plus de 0,5 pion (50 centipions ; 100 centipions = 1 pion). Les coups marqués `?` ou `??` dans les pièges sont exclus (ce sont des erreurs voulues).

Aucune leçon n'est publiée si ce script affiche une erreur.

## 6. Partie C — Bonus (après le reste)

- **Analyse de partie** : après une partie dans une salle, Stockfish note chaque coup (excellent / imprécision / erreur / gaffe), flèche du meilleur coup, courbe d'avantage.
- **Jouer contre l'ordi** : Stockfish avec 8 niveaux (option `Skill Level`).
- **Reconnaissance d'ouverture** : pendant une partie entre amis, afficher le nom de l'ouverture jouée et proposer la leçon qui va avec.

## 7. Design

- Sombre, moderne, plateau au centre et très grand sur mobile.
- Pensé d'abord pour le téléphone (la plupart des amis joueront sur iPhone).
- Couleurs du plateau agréables (pas le vert de chess.com), pièces nettes.
- Animations courtes sur les coups, rien de plus.

## 8. Ordre de construction

1. **Plateau local** : jouer à deux sur le même écran (chess.js + react-chessboard).
2. **Salles en ligne** : serveur socket.io, codes à 4 chiffres, rejoindre, jouer. Tester avec deux onglets puis deux téléphones.
3. **Horloges + fin de partie + revanche + reconnexion.**
4. **Mise en ligne** sur Render ou Railway (gratuit pour commencer ; vérifier les limites du plan gratuit avant de choisir).
5. **École d'ouvertures** : format JSON, lecteur de leçon, mode « À toi ».
6. **Stockfish** dans les leçons (correction des mauvais coups) + script de vérification.
7. **Répétition espacée** et progression.
8. **Bonus** de la partie C.

## 9. C'est réussi quand…

- Deux personnes sur deux téléphones différents jouent une partie complète avec horloge, sans bug, même si l'une recharge la page.
- Un coup illégal est impossible, même en trichant dans la console du navigateur.
- Les 8 leçons passent le script de vérification sans erreur.
- Un débutant qui finit la leçon « Partie italienne » sait jouer les 6 premiers coups ET expliquer pourquoi.
