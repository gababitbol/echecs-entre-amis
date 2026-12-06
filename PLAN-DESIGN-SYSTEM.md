# Plan — Phase 2 : système de design de Fou du Roi

> Source : `PROMPT-UI-UX.md` §5 (phase 2), `AUDIT-UX.md` (U12, U13, U14), `ETAT-DES-LIEUX.md` §4.
> Branche : `refonte-ui`. Constructeur : Claude. Relecture du plan et inspection finale : Codex.
> Autorisation : l'utilisateur a dit « fais tout » (06/12/2026). Il testera à la fin.

## 1. But

Une **seule source de vérité** pour le look du site, et un dossier de **composants communs**, sans rien casser ni changer l'apparence actuelle « Vert club » (à part les corrections voulues : contraste, mode clair).

### Critères d'acceptation (observables)

1. `client/src/ui/tokens.css` contient tous les tokens (§3). C'est le **seul** fichier CSS où une couleur est écrite en dur (hex, `rgb()` ou `rgba()` littéraux), avec deux exceptions listées :
   - les couleurs propres à l'échiquier (cases, surlignages) déclarées comme tokens `--sq-*` dans `tokens.css` ;
   - les `.svg` de `public/`.

   **Preuve** : `node scripts/check-tokens.mjs` (nouveau, §6) renvoie 0 couleur en dur dans `src/**/*.css` hors `tokens.css`, et 0 dans les `style={{…}}` des `.jsx`.
2. Les composants de §4 existent dans `client/src/ui/`, chacun avec les états normal / survol / appuyé / focus / désactivé / chargement quand ils s'appliquent.
3. Une page cachée **`/design`** affiche tous les tokens et tous les composants dans tous leurs états. Elle est :
   - en `noindex` ;
   - absente du sitemap ;
   - absente de la barre d'onglets ;
   - non pré-rendue comme page publique.
4. **Mode clair propre.** `[data-theme="light"]` sur `<html>` change les tokens. Le choix est fait dans Moi → Réglages (Sombre / Clair / Comme le téléphone), et gardé dans `localStorage.theme`. Le mode sombre reste le défaut.
5. Contraste du texte ≥ 4,5:1 dans les deux modes. **Preuve** : `scripts/check-contrast.mjs` calcule les paires texte/fond déclarées dans `tokens.css`.
6. **Aucune régression visuelle non voulue.** Captures avant/après des 11 pages de l'audit à 390×844 en mode sombre. Les différences sont expliquées une par une (attendues : contraste du carnet et des gris/rouges, tailles de texte reclassées par rôle, espacements arrondis à l'échelle de 4 px, carte « Rejoindre » restructurée).
7. `npm run build` passe. Les parcours scriptés P3 (créer une salle, 6/6) et P5 (coup au toucher + glisser) passent toujours, ainsi que les états de l'échiquier (dernier coup, sélection, coups possibles, bonne/mauvaise case). axe-core donne 0 erreur sur `/design` et sur les 11 pages (les 3 erreurs de l'audit sont corrigées dans cette phase, voir §2.8).
11. **Espacements tokenisés** : `scripts/check-tokens.mjs` signale toute valeur en px dans `margin`, `padding`, `gap`, `row-gap`, `column-gap` (CSS et `style={{…}}` des `.jsx`) qui n'est pas un token `--space-*`. Seules restent permises : `0`, les traits fins de 1 à 3 px, et les `calc()`/`max()` qui combinent un token avec `env(safe-area-inset-*)` ou une hauteur de barre.
9. **Aucune variable CSS orpheline** : `scripts/check-tokens.mjs` signale aussi toute `var(--x)` lue (CSS ou JSX) qui n'est définie dans aucun thème.
10. **Les minuteries fonctionnelles ne changent pas** : le compte à rebours de fin de vidéo (6 s) reste synchronisé avec la navigation automatique.
8. Le code mort est supprimé : `Home.jsx`, `School.jsx`, `DailyPuzzle.jsx`, et leurs styles s'ils ne servent qu'à eux.

## 2. Approche

1. **Recenser** les valeurs réellement utilisées dans `styles.css` (1 159 lignes, 184 hex, 12 sélecteurs en double, tailles 0,72 → 1,9 rem) et les ranger dans les tokens : couleurs, rayons et ombres vers le token le plus proche ; tailles de texte **par rôle** (voir §3, typographie).
2. **Écrire `tokens.css`** (importé en premier dans `main.jsx`), puis remplacer dans `styles.css` chaque **couleur**, **rayon** et **ombre** par son token, à la même place : aucune règle n'est déplacée, la cascade ne change pas. Les **espacements** (`margin`, `padding`, `gap`, en CSS et dans les `style={{…}}` des `.jsx`, ex. `Club.jsx` `marginTop: 10`) passent sur `--space-*` :
   - une valeur de l'échelle (4, 8, 12, 16, 24, 32, 48 px) prend son token, sans changement visuel ;
   - une valeur hors échelle **jusqu'à 32 px** prend le token le plus proche, à égalité le plus grand (ex. 6 → 8, 10 → 12, 14 → 16, 18 → 16, 20 → 24, 28 → 32) : écart au plus de 4 px ;
   - au-delà de 32 px, la valeur est **gardée exacte** par une composition de tokens (ex. 36 = `calc(var(--space-6) + var(--space-1))`, 40 = `--space-6 + --space-2`, 44 = `--space-6 + --space-3`) : aucun écart ;
   - les **compensations de mise en page** ne sont pas arrondies isolément : la barre d'onglets a une seule source, `--tabbar-h: calc(var(--tab-h) + 2 * var(--tabbar-pad) + 1px)`, dérivée de ses propres dimensions (`--tab-h` 48 px, ≥ 44 px tactiles ; `--tabbar-pad` = `--space-2`), et tous ses lecteurs (`.feed`, `.app-main`, `.me-space`, toasts) lisent `--tabbar-h`. La barre fait 65 px comme avant (6 + 52 + 6 + 1), et le fil la réserve exactement (avant : 64 px réservés, 1 px recouvert) ;
   - les pages qui bougent sont listées dans le compte rendu (critère 6) ;
   - les valeurs en `rem`/`em` d'espacement sont converties en px (16 px = 1 rem) puis suivent la même règle ;
   - restent hors tokens : `0`, les traits de 1 à 3 px, les `env(safe-area-inset-*)`, les pourcentages et `auto`.
   Les **durées** :
   - les transitions et animations d'interface prennent `--dur-fast`, `--dur-normal` ou `--dur-slow` ;
   - les **minuteries fonctionnelles** gardent leur durée exacte. Elles passent par un token sémantique partagé avec le JavaScript : `--dur-autonext: 6s` pour `.next-count`, lu dans `Feed.jsx` via une constante unique `AUTO_NEXT_MS = 6000`, qui pose la variable CSS en ligne. Pareil pour toute animation dont la durée est liée à un `setTimeout`, recensées par recherche de `setTimeout` dans les composants.
3. **Sélecteurs en double : PAS de fusion en phase 2.** Ils restent où ils sont : les fusionner déplacerait des déclarations et changerait la cascade (ex. `.play-card` l. 740 donne la mise en page, l. 822 seulement la transition). Ils sont seulement tokenisés. La fusion se fera page par page en phase 5, quand chaque page est réécrite avec les composants.
4. **Composants** dans `client/src/ui/` (un fichier par composant + `ui.css` pour leurs styles, uniquement à base de tokens). Les composants existants équivalents deviennent des ré-exports ou sont remplacés :
   - `FouEmpty` → `EmptyState` ;
   - `Sheet` (dans `RoomGame.jsx`) → `ui/Sheet` ;
   - `CodeBoxes` → `ui/CodeInput` ;
   - `Paywall` → `ui/Paywall`.

   Les pages ne sont **pas** réécrites en phase 2 : on remplace seulement ces 4 équivalents. La migration complète page par page se fait en phase 5.
5. **Page `/design`** : composant `DesignPage`, chargé à la demande (`import()`) pour ne pas grossir le paquet principal. La route est ajoutée dans `App.jsx`.
6. **Mode clair**, avec deux portées de thème **complètes** :
   - `:root, [data-theme="dark"]` définit tous les tokens sombres. `[data-theme="light"]` définit **tous** les tokens clairs : fond `#f6f4ee`, surfaces blanches, texte `#14231c`, accent vert plus foncé `#2f7d32` pour le contraste. Aucun token n'est défini dans un seul des deux thèmes.
   - **Chaque élément porteur de `data-theme`** (y compris `<html>`) reçoit aussi `color: var(--text); background-color: var(--bg); color-scheme: dark|light;`. Le texte hérité est ainsi recalculé à chaque frontière de thème, et pas seulement sur `body`.
   - Les zones qui restent sombres (fil vidéo `.feed`, mur payant sur vidéo, parties `in-game`) portent `data-theme="dark"`, donc la portée sombre complète, avec leurs propres `color` et `background`.
   - Un petit script inline dans `index.html` applique le thème avant l'affichage, pour éviter le flash. Vérification : captures du fil, du mur payant et d'une partie **sous un document clair**.
7. **Icônes** : remplacer les emoji des menus de partie (🏳️ 🚪 📤 ↩️ ♟) par des icônes de `Icons.jsx` (U14).
8. **Accessibilité de l'existant** (sinon le critère 7 est impossible) :
   - jauge de niveau `.level` (`Lesson.jsx`, `LessonTile.jsx`) : `role="img"` + `aria-label` (au lieu d'un `aria-label` sur un `span` générique) ;
   - carte « Rejoindre » de `/jouer` (`Tabs.jsx`) : le bouton qui ouvre et le champ de code deviennent deux éléments frères, plus de champ dans un `role="button"` ;
   - étiquette de rareté du carnet : couleur à base de tokens contrastés.

## 3. Tokens

- **Couleurs** :
  - `--bg`, `--surface-1`, `--surface-2`, `--border` ;
  - `--text`, `--text-2` (secondaire) ;
  - `--accent`, `--on-accent` ;
  - `--success`, `--error`, `--warning` ;
  - `--gold`, réservé aux récompenses (ceintures, diplômes, logo) ;
  - plus `--sq-light`, `--sq-dark`, `--sq-last`, `--sq-selected`, `--sq-hint`, `--sq-good`, `--sq-bad`. Tous les lecteurs sont migrés vers ces noms (`GameBoard.jsx` l. 70-119, `QuizBoard`, `styles.css`). Les anciens noms (`--last-move`, `--selected`, `--hint`, `--good-square`, `--bad-square`, `--muted`, `--surface`) restent comme **alias** dans les deux thèmes (`--last-move: var(--sq-last)`…) jusqu'à la phase 5. Le contrôle des variables orphelines (critère 9) garantit qu'aucun lecteur ne pointe dans le vide.
- **Typographie** : Fraunces (titres) + Inter (texte), 2 polices maximum. Échelle à 5 tailles :
  - `--text-giant` 2.5rem ;
  - `--text-title` 1.75rem ;
  - `--text-subtitle` 1.25rem ;
  - `--text-body` 1rem, soit 16 px, minimum pour le texte courant sur mobile ;
  - `--text-small` 0.875rem (14 px), pour les étiquettes et les aides secondaires seulement.

  Le classement se fait **par rôle**, pas par valeur la plus proche :
  - texte qu'on lit (paragraphes, descriptions de cartes, texte des leçons) → `--text-body` ;
  - étiquettes, badges, légendes, aides sous un champ (`.hint`, `.game-hint`) → `--text-small`.

  Toute taille qui change de plus de 1 px est listée dans le compte rendu.

  Classe `.num`, avec `font-variant-numeric: tabular-nums`, pour les horloges et les scores.
- **Espacement** : `--space-1` 4 · `--space-2` 8 · `--space-3` 12 · `--space-4` 16 · `--space-5` 24 · `--space-6` 32 · `--space-7` 48.
- **Arrondis** : `--radius-sm` 10 px · `--radius-md` 16 px · `--radius-lg` 24 px · `--radius-pill` 999 px. La pilule est une forme, pas un 4e arrondi de carte.
- **Élévation** : `--shadow-1`, `--shadow-2`, `--shadow-3`.
- **Minuteries fonctionnelles** (pas de l'animation décorative) : `--dur-autonext` 6s, synchronisée avec `AUTO_NEXT_MS` en JS.
- **Mouvement** : `--dur-fast` 120 ms · `--dur-normal` 200 ms · `--dur-slow` 320 ms · `--ease-out` cubic-bezier(0.2, 0, 0, 1) · `--ease-spring` cubic-bezier(0.34, 1.56, 0.64, 1). `prefers-reduced-motion` ramène toutes les durées à 0 ms.

## 4. Composants (`client/src/ui/`)

| Composant | Rôle |
|---|---|
| `Button` | Variantes `primary` / `secondary` / `ghost` / `danger`. Props `loading`, `disabled`, `wide`, `icon`. Appui : `scale(0.97)`. |
| `IconButton` | `aria-label` obligatoire, zone tactile ≥ 44×44 px. |
| `Card` | Surface, avec une variante cliquable (`<button>` ou `<a>`, jamais une `div` cliquable). |
| `Sheet` | Bottom sheet : fond, fermeture par glisser vers le bas, Échap, piège du focus. |
| `Modal` | Fenêtre centrée, même comportement que `Sheet`. |
| `Toast` + `toast()` | Message court en bas, `aria-live="polite"`. |
| `Badge` | Variantes neutre / accent / or. |
| `Tabs` | Onglets en haut de page, `role="tablist"`. |
| `ProgressBar`, `ProgressRing` | Barre et anneau de progression. |
| `CodeInput` | 4 chiffres, clavier numérique, validation automatique au 4e chiffre. Reprend `CodeBoxes`. |
| `Skeleton` | Bloc qui pulse, à la forme du contenu attendu. |
| `EmptyState` | Le Fou + une phrase + un bouton. Remplace `FouEmpty`. |
| `ErrorState` | Message humain + bouton « Réessayer ». |
| `OfflineBanner` | Écoute `online` / `offline`. Monté dans `App`, visible seulement hors ligne. |
| `Avatar` | Initiale + anneau à la couleur de la ceinture. |
| `Paywall` | Ce qu'on rate + l'offre + un bouton fermer. Reprend l'actuel. |

## 5. Hors périmètre (non-goals)

- Pas de nouvelle mise en page des pages : c'est la phase 5.
- Pas de nouvelle dépendance : tout est fait en React et CSS.
- Pas de changement de prix ni d'offre : c'est le plan abonnements, après.
- Pas de changement du serveur (`server/`).
- Pas de Tailwind : le projet est en CSS simple, on garde.

## 6. Vérification

Les commandes sont lancées depuis `client/`.

1. `npm run build` → succès, poids du JS principal ≤ 171 Ko compressés (pas de hausse ; `/design` est à part).
2. `node scripts/check-tokens.mjs` → « 0 couleur en dur hors tokens.css », « 0 espacement hors échelle », « 0 variable orpheline ». Le script parcourt :
   - les `.css` de `src` ;
   - les `.jsx` : `style={{…}}`, et les chaînes `#xxxxxx` / `rgb(` / `rgba(` dans les `.jsx` hors `Icons.jsx` et les SVG inline du logo.
3. `node scripts/check-contrast.mjs` → toutes les paires texte/fond ≥ 4,5:1 (≥ 3:1 pour le texte ≥ 24 px), en sombre et en clair.
4. **Outils d'audit versionnés** : les scripts Playwright de l'audit sont ajoutés au dépôt dans `audit/tools/`, avec leur propre `package.json` (`playwright`, `@axe-core/playwright`, `pixelmatch`, `pngjs`), sans toucher aux dépendances du site :
   - `shots.mjs BASE OUT [theme]` : 11 pages à 390×844, état navigateur fixé (`welcomed`, `introSeen`, `firstDay` ancien, animations coupées, vidéos masquées), axe-core ;
   - `journeys.mjs BASE` : P3 ×6 et P5 ;
   - `diff.mjs AVANT APRES` : différence de pixels.

   On les lance depuis `audit/tools` après `npm install`, avec Google Chrome installé (`channel: "chrome"`).

   **Captures avant/après** :
   - **ancien code** : la version en ligne actuelle (https://fou-du-roi.vercel.app). Le même code est conservé au commit `a0d860d`, base de la phase 2 ;
   - **nouveau code** : `npm run build` dans `client/` **sans** `VITE_SOCKET_URL`, puis `npm start` dans `server/` (le serveur Node sert `client/dist` **et** les salles sur le même port 3001), avec un contrôle de disponibilité `curl -sf http://localhost:3001/healthz` avant les scripts. Les parcours P3/P5 tournent sur `http://localhost:3001`.

   Mêmes 11 pages, même taille. On compare les images (différence de pixels avec une tolérance d'anti-crénelage). Chaque page qui diffère de plus de 0,5 % est regardée et la différence justifiée dans le compte rendu.
5. `/design` à 390 et 1440, en sombre et en clair : capture et axe-core = 0 erreur.
6. Parcours P3 (6 créations de salle sur 6) et P5 (toucher + glisser) relancés sur `http://localhost:3001` (nouveau build servi par le serveur Node, voir 4). Les états de l'échiquier sont contrôlés par capture : sélection d'une pièce (cercle des coups possibles), dernier coup surligné, et dans une leçon une bonne et une mauvaise case.
7. Vérification manuelle des comportements :
   - le `Sheet` se ferme en glissant vers le bas ;
   - le `Toast` s'annonce ;
   - le `CodeInput` valide au 4e chiffre ;
   - le bandeau hors ligne apparaît en coupant le réseau (Playwright `context.setOffline(true)`).

## 7. Risques

- Le remplacement mécanique des couleurs peut toucher une couleur volontairement différente (ex. rouge d'erreur des sous-titres). Les captures avant/après le détectent.
- Les sélecteurs en double restent en phase 2 (dette connue, traitée en phase 5).
- Le mode clair n'a jamais existé : certaines pages (fil vidéo, partie) restent volontairement sombres, car la vidéo est sombre. Elles sont marquées `data-theme="dark"` localement.
