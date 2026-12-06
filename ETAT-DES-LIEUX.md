# État des lieux — Fou du Roi (phase 0, 6 décembre 2026)

> Lecture seule : aucun fichier du site n'a été modifié pour écrire ce document.

## 1. La stack

| Partie | Outil |
|---|---|
| Site | Vite 8 + React 19, un seul fichier `App.jsx` qui choisit la page (pas de React Router : mini-routeur maison `router.jsx`) |
| Échiquier | `react-chessboard` 5 + `chess.js` 1.4 |
| Temps réel (salles) | `socket.io-client` → serveur Node/Express/socket.io sur Render (`server/rooms.js`, `server/index.js`) |
| Moteur | Stockfish « lite » mono-thread (WASM) dans `public/stockfish/`, chargé à la demande (`engine.js`) |
| Comptes | Supabase (`account.js`), **pas encore activé** (clés absentes, `accountsReady = false`) |
| Abonnement | « Mode test » en localStorage (`club.js`) : une seule offre Club 4,99 €/mois ou 39 €/an |
| Vidéos | Remotion (`/videos`), MP4 1080×1920 hébergés sur une Release GitHub, affiches sur Vercel |
| SEO | Pré-rendu HTML par page (`scripts/prerender.mjs`), sitemap, JSON-LD |
| Hébergement | Vercel (site statique) + Render (serveur des salles) |
| Tests | **Aucun** (ni unitaires, ni Playwright) |

## 2. Les pages (routes)

| Route | Composant | Rôle |
|---|---|---|
| `/` | `Feed` | Fil vidéo en swipe (accueil) |
| `/lecons` | `VideosPage` (Tabs.jsx) | Grille de toutes les leçons |
| `/ecole/:id` | `Lesson` | Leçon : vidéo + « À toi » sur l'échiquier |
| `/jouer` | `PlayPage` (Tabs.jsx) | Créer / rejoindre une salle, à deux, contre le Fou |
| `/creer`, `/rejoindre` | `CreateRoom`, `JoinRoom` | Anciennes pages de création / connexion (doublon de `/jouer`) |
| `/partie/:clé` | `RoomGame` | Partie en ligne entre amis |
| `/local` | `LocalGame` | À deux sur le même téléphone |
| `/robot`, `/robot/partie` | `RobotSetup`, `RobotGame` | Contre le Fou (5 niveaux) |
| `/ceintures` | `BeltsPage` (Tabs.jsx) | Ceintures (écran « bientôt ») |
| `/analyse` | `AnalysisPage` (Tabs.jsx) | Analyse de parties (écran « bientôt ») |
| `/moi`, `/moi/paiements` | `MeSpace`, `PaymentsPage` | Espace perso, abonnement, paiement |
| `/club`, `/club/paiement` | `ClubPage`, `CheckoutPage` | Tarifs (1 seule offre) + paiement test |
| `/compte` | `AccountPage` | Connexion / création de compte (désactivé) |
| `/carnet`, `/carnet/:id` | `Carnet`, `Review` | Carnet de pièges (révision espacée) |

**Pas encore construit** : page Tarifs à 3 offres, ceintures avec examens, analyse chess.com / Lichess, offre Famille, Maître (voir `PLAN-abonnements.md`).

## 3. Les composants (taille en lignes)

Gros fichiers : `Lesson.jsx` 566 · `RoomGame.jsx` 450 · `RobotGame.jsx` 334 · `Feed.jsx` 328 · `Home.jsx` 321 · `Tabs.jsx` 247 (contient 6 pages à lui seul) · `MeSpace.jsx` 194.

Petits composants réutilisés : `GameBoard`, `QuizBoard`, `MoveList`, `CodeBoxes`, `PromotionPicker`, `Paywall`, `Icons`, `Chat`, `Intro`, `Welcome`.

Il **manque** les composants de base communs : Bouton, Carte, Bottom sheet, Toast, Squelette, Écran d'erreur. Chaque page refait les siens (`Sheet` vit dans `RoomGame.jsx`, `FouEmpty` dans `Tabs.jsx`).

## 4. Problèmes techniques visibles

1. **Code mort** : `Home.jsx` (321 lignes) et `School.jsx` ne sont plus importés par aucune page (ainsi que ce qu'ils sont seuls à utiliser, comme `DailyPuzzle`, `LessonTile`). Les pages `/creer` et `/rejoindre` font doublon avec `/jouer`.
2. **Un seul fichier CSS de 1 159 lignes** construit par couches successives (« overrides Nuit royale », puis « Vert club »…) :
   - **184 couleurs écrites en dur** (hexadécimales) malgré les variables `--bg`, `--accent`… ;
   - **12 sélecteurs définis deux fois** (`.badge`, `.play-card`, `.tab-icon`, `.link-btn`, `.fou-empty`…) : la 2e définition écrase la 1re, c'est fragile ;
   - 23 animations `@keyframes` (dont une collision déjà corrigée une fois).
3. **Styles en ligne** dans les composants (12 blocs `style={{…}}`) et quelques couleurs en dur dans les JSX (`Welcome.jsx`).
4. **Emoji utilisés comme icônes** dans les menus de partie (🏳️ 🚪 📤 ↩️) alors que le reste du site utilise des icônes dessinées (`Icons.jsx`).
5. **Pas de découpage du code** : tout le site est un seul fichier JavaScript.
6. **Aucun test automatique.**
7. Le **logo** (Fou doré) et la **vidéo** (palette noir et or en cours de remplacement) ne sont pas encore à la couleur vert club du site.

## 5. Poids chargé au premier affichage

Le site est **un seul paquet** : chaque page charge la même chose.

| Fichier | Brut | Compressé (gzip) |
|---|---|---|
| JavaScript (`index-*.js`) | 547 Ko | **171 Ko** (budget visé : ≤ 170 Ko) |
| CSS | 65 Ko | 13,5 Ko |
| Polices Google (Inter + Fraunces) | — | ≈ 115 Ko |

Ce qu'il y a dans le paquet : React + React DOM, `react-chessboard`, `chess.js`, `socket.io-client` (chargé même sur le fil vidéo, qui n'en a pas besoin), les 43 leçons en JSON, la liste des vidéos et des affiches.
Stockfish (≈ 1 Mo) et Supabase sont déjà chargés à la demande, c'est bien.

**En plus, sur le fil vidéo** : 2 vidéos complètes de ≈ 3,6 Mo chacune dès l'arrivée (`preload="auto"`), soit **7,8 Mo** au total pour la page d'accueil.
