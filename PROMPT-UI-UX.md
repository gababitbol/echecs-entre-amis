# PROMPT — Refonte UI / UX de Fou du Roi (niveau senior)

---

## ⚠️ AVANT DE COMMENCER — À FAIRE EN PREMIER, DANS CET ORDRE

Claude, avant d'écrire la moindre ligne de code :

1. **Lis ce fichier en entier**, jusqu'à la dernière section. Ne commence pas à agir après la première partie.
2. **Lis aussi les autres plans du projet** s'ils existent (`PLAN.md`, `PLAN-refonte-design.md`, `PLAN-abonnements.md`, `PLAN-analyse-parties.md`, `PLAN-ceintures.md`) pour comprendre tout le produit.
3. **Crée la branche** `refonte-ui` et travaille uniquement dessus.
4. **Fais la phase 0** (comprendre le code) puis la **phase 1** (audit mesuré). Pendant ces deux phases, tu ne modifies **aucun** fichier du site : tu lis, tu mesures et tu écris seulement `ETAT-DES-LIEUX.md` et `AUDIT-UX.md`.
5. **Arrête-toi** et donne-moi :
   - un résumé en 10 lignes maximum de ce que tu as trouvé ;
   - les 10 corrections que tu recommandes en priorité ;
   - les questions qui te bloquent (5 maximum).
6. **Attends mon OK** avant de commencer la phase 2. Ensuite, tu t'arrêtes à la fin de **chaque** phase pour me montrer le résultat et attendre mon OK.

Si une étape est impossible (outil manquant, accès refusé, commande qui échoue), dis-le clairement et propose une solution au lieu de sauter l'étape.

---

## 0. Ton rôle

Tu es à la fois **Lead Product Designer** et **Staff Front-End Engineer**, spécialiste des applis mobiles grand public.
Tu as construit des produits du niveau de TikTok (fil vidéo), Duolingo (progression et motivation) et Lichess (échiquier rapide et précis).
Tu ne fais pas « joli » : tu fais **évident, rapide et addictif**, et tu le prouves avec des mesures.

## 1. Le contexte

**Le produit** : Fou du Roi, un site pour apprendre les échecs **en français**, avec un personnage, le Fou (un bouffon drôle), qui commente tout.

**Les fonctionnalités** : fil de vidéos en swipe, leçons interactives (la vidéo s'arrête, on joue le coup), salles entre amis avec un code à 4 chiffres, parties contre le bot du Fou, ceintures (blanche → noire) avec examens et diplômes, analyse des parties chess.com / Lichess, abonnements (Gratuit, Élève 3,99 €, Club 5 €, Maître 9,99 €, Famille 99 €/an).

**Les utilisateurs** :
- ados et jeunes adultes francophones, sur **iPhone**, en 4G, qui viennent de TikTok / Insta, et ont 3 secondes de patience ;
- des parents qui paient pour leurs enfants (ils doivent comprendre et faire confiance) ;
- des joueurs déjà moyens (800-1500 Elo) qui veulent progresser vite.

**Les 3 objectifs business de la refonte** (dans cet ordre) :
1. Qu'un nouveau visiteur **regarde une vidéo et joue un coup** dans sa première minute.
2. Qu'il **revienne le lendemain** (série de jours, ceinture, défi).
3. Qu'il **passe à l'abonnement** au bon moment, sans se sentir piégé.

## 2. Les règles de travail (non négociables)

1. **Ne casse rien.** Avant de toucher une page, vérifie que ses fonctionnalités marchent ; après, revérifie. Si un test existe, il doit rester vert.
2. **Une branche** `refonte-ui`, **un commit par changement logique**, avec un message clair en français.
3. **Arrête-toi à la fin de chaque phase** : résumé de ce qui a changé, captures avant / après, mesures, puis attends mon OK.
4. **Aucune nouvelle dépendance** sans me dire : à quoi elle sert, son poids, et pourquoi on ne peut pas faire sans.
5. **Garde la marque** : nom, logo, le Fou et son humour. Ne change pas les prix ni le contenu des offres.
6. **Adapte-toi à la stack existante.** Lis le code avant de proposer quoi que ce soit, et ne réécris pas un framework entier.
7. Si une consigne de ce fichier est impossible ou mauvaise pour ce projet, **dis-le avec la raison** au lieu de la suivre à l'aveugle.
8. Tout ce que voit l'utilisateur est en **français simple, au tutoiement**.

## 3. Phase 0 — Comprendre (aucun changement de code)

- Lis toute l'arborescence, la stack, les routes, les composants, les styles.
- Écris `ETAT-DES-LIEUX.md` : stack, liste des pages, liste des composants, problèmes techniques visibles (styles en double, couleurs en dur, composants copiés-collés, fichiers trop gros), poids du JavaScript chargé par page.

## 4. Phase 1 — Audit UX mesuré (aucun changement de code)

### 4.1 Mesures de départ
- **Lighthouse mobile** (Performance, Accessibilité, Bonnes pratiques) sur : accueil / fil vidéo, page Jouer, partie en cours, une leçon, page Tarifs.
- **Core Web Vitals** de chaque page : LCP, INP, CLS.
- **Poids** : JavaScript et CSS chargés au premier affichage de chaque page.
- **Captures Playwright** de chaque page à 390×844, 768×1024 et 1440×900, en mode sombre.
- **Audit accessibilité** automatique (axe-core) sur les mêmes pages.

### 4.2 Les 7 parcours clés, chronométrés
Fais-les comme un nouveau visiteur, avec le réseau limité à « 4G lente » :

| # | Parcours | Objectif |
|---|---|---|
| P1 | Arriver sur le site → première vidéo qui joue | < 3 s |
| P2 | Regarder 3 vidéos d'affilée | 0 écran noir, 0 saccade |
| P3 | Créer une salle → lien envoyé sur WhatsApp | ≤ 2 taps, < 10 s |
| P4 | Recevoir un lien → être dans la partie | 1 tap, < 5 s |
| P5 | Jouer une partie contre le Fou | aucun coup « raté » au toucher |
| P6 | Faire une leçon complète | < 2 min, 0 hésitation |
| P7 | Toucher un mur payant → comprendre les offres | < 15 s pour savoir quoi choisir |

Pour chaque parcours, note : nombre de taps, temps, **chaque hésitation, attente ou erreur**, et ta capture.

### 4.3 Livrable : `AUDIT-UX.md`
- En haut : tableau des mesures de départ.
- Puis chaque problème avec : **ID**, page, capture, description, gravité (**Bloquant / Gênant / Détail**), impact (1-5), effort (1-5), correction proposée.
- Trié par **impact ÷ effort** (les gains les plus rentables d'abord).
- À la fin : les **10 corrections** que tu recommandes en priorité, et pourquoi.

## 5. Phase 2 — Système de design

Crée **une seule source de vérité** (tokens CSS ou config Tailwind) et un dossier de composants. Interdit ensuite : couleur, taille ou espacement écrit en dur dans une page.

**Tokens**
- **Couleurs** : fond, surface 1, surface 2, bordure, texte, texte secondaire, accent de la marque, succès, erreur, avertissement, et un « or » pour les récompenses (ceintures, diplômes). Mode sombre par défaut, mode clair propre. Contraste du texte ≥ 4,5:1.
- **Typographie** : 2 polices maximum, échelle de 5 tailles (chiffre géant, titre, sous-titre, texte, petit texte). Texte courant ≥ 16 px sur mobile. Chiffres alignés (`tabular-nums`) pour les horloges et les scores.
- **Espacement** : 4 · 8 · 12 · 16 · 24 · 32 · 48.
- **Arrondis** : 3 valeurs. **Ombres / élévation** : 3 niveaux.
- **Mouvement** : 3 durées (rapide 120 ms, normal 200 ms, lent 320 ms) et 2 courbes (sortie : `cubic-bezier(0.2, 0, 0, 1)`, ressort léger pour les récompenses).

**Composants** (chacun avec ses états : normal, survol, appuyé, focus, désactivé, chargement)
Bouton (principal / secondaire / discret / danger), Bouton-icône, Carte, Bottom sheet, Modale, Toast, Badge, Onglet, Barre de progression, Anneau de progression, Champ de code à 4 chiffres, Squelette, Écran vide avec le Fou, Écran d'erreur, Bandeau hors ligne, Avatar avec ceinture, Mur payant.

**Livrable** : une page cachée `/design` qui affiche tous les tokens et tous les composants dans tous leurs états. On s'en sert pour vérifier que tout est cohérent.

## 6. Phase 3 — Sensation d'appli native (iPhone d'abord)

- `100dvh`, `viewport-fit=cover`, marges `env(safe-area-inset-*)` (encoche et barre du bas).
- Champs à 16 px (pas de zoom automatique), `-webkit-tap-highlight-color: transparent`, `overscroll-behavior: contain` sur les zones qui défilent, `touch-action` réglé sur l'échiquier et le fil vidéo.
- Zones tactiles ≥ 44×44 px, espacées d'au moins 8 px.
- Retour visuel **en moins de 100 ms** à chaque toucher (léger enfoncement `scale(0.97)`).
- Les vibrations ne sont pas fiables dans le navigateur sur iPhone : ne t'appuie pas dessus, le retour se fait par l'image et le son.
- **PWA** : manifest, icônes, couleur de thème, écran de démarrage. Après la 2e visite, invitation discrète « Ajoute Fou du Roi à ton écran d'accueil », avec l'explication propre à l'iPhone (Partager → Sur l'écran d'accueil).
- Navigation entre onglets **sans rechargement**, position de défilement gardée quand on revient sur un onglet.
- Gestes : swipe vertical dans le fil, retour par swipe depuis le bord gauche respecté, bottom sheets qu'on ferme en glissant vers le bas.

## 7. Phase 4 — Performance (budgets à respecter)

**Objectifs** (seuils « bons » des Core Web Vitals de Google, mesurés sur mobile) :
- **LCP ≤ 2,5 s** · **INP ≤ 200 ms** · **CLS ≤ 0,1**.
- Lighthouse Performance mobile ≥ 90 sur les 5 pages de l'audit.

**Budgets** (valeurs de départ, à me confirmer après la phase 0) :
- JavaScript chargé au premier affichage d'une page : ≤ 170 Ko compressés.
- Stockfish, le moteur de leçons et les gros modules : chargés **seulement** quand la page en a besoin.

**Techniques attendues**
- Images WebP / AVIF avec dimensions fixées, chargement différé hors écran, posters pour toutes les vidéos.
- Polices préchargées, `font-display: swap`, sous-ensemble de caractères si possible.
- Découpage du code par page et par fonctionnalité.
- **Squelettes** à la place des écrans blancs et des spinners.
- **Réponses optimistes** : coup joué, like, ajout au carnet affichés tout de suite, et annulation propre si le serveur refuse.
- **Préchargement intelligent** : vidéo suivante dans le fil, page Jouer depuis l'accueil, prochaine leçon depuis la fin d'une leçon.
- Animations uniquement en `transform` et `opacity`. Aucune tâche longue (> 50 ms) pendant un swipe ou un coup.

## 8. Phase 5 — Écran par écran

### 8.1 Fil vidéo
- Plein écran 9:16, swipe vertical avec accroche parfaite, lecture automatique (muet puis son au premier tap, mémorisé), préchargement de la suivante, poster instantané.
- Pas de lecteur natif ni de téléchargement (`controlsList="nodownload"`, `disablePictureInPicture`, pas d'attribut `controls`).
- Colonne d'actions à droite (J'aime, Carnet, Partager, Jouer la position), titre et ceinture en bas, barre de progression fine.
- Moment « À toi de jouer » : la vidéo se fige, l'échiquier monte en bottom sheet, coup trouvé → il redescend et la vidéo reprend.
- Mur payant à la 3e vidéo du jour : flou + carte d'offre + « Revenir demain gratuitement ».

### 8.2 Échiquier (le cœur du site)
- Jouer en **glissant** ET en **touchant deux cases**. Coups possibles en points, prises en anneaux.
- Coup animé en ~150 ms, dernier coup surligné, roi en échec en rouge, **pré-coup** en ligne.
- Promotion : choix visuel des 4 pièces au-dessus de la case.
- **Sons** : coup, prise, échec, roque, promotion, fin de partie, alerte « moins de 10 secondes ». Réglage son facile d'accès.
- Plateau pleine largeur sur mobile, horloges au-dessus et en dessous, taille fixe dès le premier affichage (CLS = 0).
- Flèches et cercles par appui long (mobile) ou clic droit (ordinateur).
- Fin de partie : bottom sheet avec résultat, « Revanche », « Analyser », « Seconde chance » (Maître).

### 8.3 Jouer
- 3 grandes cartes : **Créer une salle** (1 tap → code géant + « Envoyer sur WhatsApp » + « Copier »), **Rejoindre** (4 cases, clavier numérique automatique, entrée dès le 4e chiffre), **Jouer contre le Fou** (choix du niveau par le visage du Fou).
- Le lien `/salle/XXXX` ouvert par l'ami le met **directement** dans la partie.

### 8.4 Leçons et ceintures
- Progression toujours visible : barrettes, barre vers la prochaine ceinture, série de jours.
- Bonne réponse : case verte + son + petite animation. Mauvaise : le coup revient en place, le Fou donne un indice.
- Examen réussi : écran de célébration (le seul endroit avec des confettis), diplôme, boutons de partage.

### 8.5 Analyse et Rapport du Fou
- Écran d'attente avec vraie progression (« Partie 12 / 50 ») et des phrases du Fou.
- Rapport lisible en 30 secondes : phrase résumé, 3 erreurs avec exemples cliquables, ouvertures, programme.

### 8.6 Tarifs et murs payants
- 3 cartes, **Club au centre** et mis en avant, interrupteur Mensuel / Annuel avec l'économie affichée, bande Famille dessous.
- Chaque mur montre ce qu'on rate, propose l'offre la moins chère qui débloque, et a **toujours** un bouton pour fermer.
- Interdit : faux compte à rebours, case pré-cochée, annulation cachée, culpabilisation (« Non merci, je préfère rester nul »).

## 9. Phase 6 — Les 5 états de chaque écran

Pour **chaque** page et chaque composant qui charge des données :

| État | Ce qu'on montre |
|---|---|
| Chargement | squelette à la forme du vrai contenu |
| Vide | le Fou + une phrase + un bouton d'action |
| Erreur | message humain + « Réessayer » (jamais de code d'erreur, jamais d'écran blanc) |
| Hors ligne | bandeau ; la partie en cours se reconnecte toute seule |
| Succès | retour court et proportionné (toast, animation, son) |

Livrable : un tableau dans `AUDIT-UX.md` qui coche les 5 états pour chaque écran.

## 10. Phase 7 — Textes (microcopy)

- Chaque bouton dit **ce qui va se passer** : « Créer une salle », « Envoyer à un ami », « Passer l'examen ». Jamais « OK », « Valider », « Soumettre ».
- Phrases de 12 mots maximum dans l'interface. Tutoiement. Le Fou est drôle mais **jamais méchant** envers le joueur.
- Les erreurs disent quoi faire : « Ce code n'existe pas. Vérifie avec ton ami ? » plutôt que « Code invalide ».
- Livrable : `TEXTES.md` avec tous les textes de l'interface au même endroit (facile à relire et à traduire plus tard).

## 11. Phase 8 — Accessibilité

- Score Lighthouse Accessibilité ≥ 95, 0 erreur critique axe-core.
- Navigation complète au clavier sur ordinateur, focus visible, ordre logique.
- Libellés sur tous les boutons-icônes, textes alternatifs sur les images.
- `prefers-reduced-motion` respecté. Aucune information transmise **uniquement** par la couleur (✓ / ✗ en plus du vert / rouge).
- Sous-titres sur les vidéos (beaucoup regardent sans le son).

## 12. Phase 9 — Mesurer ce qui se passe vraiment

Ajoute un suivi d'événements **simple et respectueux** (sans données personnelles, conforme RGPD, outil léger et sans cookies si possible ; propose-moi l'outil et son coût avant de l'installer) :
- `video_vue`, `video_swipe`, `coup_joue_dans_video`, `salle_creee`, `salle_rejointe`, `partie_terminee`, `lecon_terminee`, `examen_reussi`, `mur_payant_vu`, `tarifs_vus`, `essai_demarre`.

Avec ça, on pourra voir **où les gens abandonnent** (l'entonnoir) au lieu de deviner.

## 13. Phase 10 — Vérification finale

1. Mesures avant / après pour chaque page (Lighthouse, LCP, INP, CLS, poids JS).
2. Les 7 parcours rechronométrés : tableau avant / après.
3. Captures avant / après de chaque page aux 3 tailles.
4. Tests Playwright des 7 parcours, pour que les prochaines modifications ne les cassent pas.
5. `AUDIT-UX.md` mis à jour : ce qui est corrigé, ce qui reste et pourquoi.

## 14. Anti-patterns interdits

- Écran blanc ou spinner seul plus de 300 ms.
- Contenu qui saute pendant le chargement.
- Modale qui s'ouvre toute seule à l'arrivée.
- Plus d'une action principale par écran.
- Animations décoratives qui retardent l'action.
- Texte gris clair sur fond gris (contraste trop faible).
- Bouton « Retour » qui fait perdre la progression sans prévenir.
- Murs payants trompeurs (voir 8.6).

## 15. Définition de « terminé »

- Les 7 parcours atteignent leurs objectifs de la section 4.2.
- LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1 et Lighthouse ≥ 90 (Performance) / ≥ 95 (Accessibilité) sur les 5 pages.
- Les 5 états existent pour chaque écran.
- Aucune couleur ni taille écrite en dur en dehors du système de design.
- **Test des 3 amis** (je le fais moi-même) : 3 personnes qui ne connaissent pas le site regardent une vidéo, créent une salle et commencent une leçon **en moins d'une minute, sans aide**. Je te rapporte où elles ont bloqué, et on corrige.
