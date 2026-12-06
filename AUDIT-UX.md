# Audit UX — Fou du Roi (phase 1, 6 décembre 2026)

> Mesuré sur le site en ligne (https://fou-du-roi.vercel.app), sans rien modifier.
> Captures : `audit/captures/` · chiffres bruts : `audit/mesures.json`.

## Comment j'ai mesuré (et les limites)

- **Lighthouse 13**, profil mobile (réseau 4G lente et processeur ralenti simulés).
- **Playwright** avec Google Chrome en émulation iPhone (390×844, tactile, mode sombre), et le réseau limité en « 4G lente » (150 ms de latence, 1,6 Mbit/s).
- **axe-core** pour l'accessibilité (règles WCAG 2.1 AA).
- **Limites** :
  - Pas de vrai Safari ni de vrai iPhone : à confirmer sur ton téléphone.
  - L'INP ne se mesure pas en laboratoire. J'ai utilisé à la place le « temps de blocage total » (TBT), qui mesure les mêmes gels de la page.
  - Le Mac refaisait les vidéos en même temps : les temps de calcul sont peut-être un peu plus mauvais que la réalité. Les temps de réseau ne changent pas.
  - Le parcours P6 (leçon complète) n'est mesuré que jusqu'au départ de la leçon : la suite demande un humain.

## 1. Mesures de départ

### Lighthouse mobile

| Page | Performance | Accessibilité | Bonnes pratiques | LCP | CLS | TBT (≈ INP) |
|---|---|---|---|---|---|---|
| Accueil / fil vidéo `/` | **36** | 100 | 100 | **40,5 s** | 0 | **4 710 ms** |
| Jouer `/jouer` | 80 | 100 | 100 | 3,8 s | 0 | 10 ms |
| Partie en cours `/robot/partie` | 98 | 100 | 100 | 1,9 s | 0 | 0 ms |
| Leçon `/ecole/fried-liver` | **42** | 95 | 100 | **5,1 s** | 0 | **5 820 ms** |
| Tarifs `/club` | 88 | 100 | 100 | 3,3 s | 0 | 10 ms |

Objectifs : Performance ≥ 90, LCP ≤ 2,5 s, CLS ≤ 0,1. Le CLS est parfait partout. Le problème est **la vidéo** (accueil et leçon).

### Poids au premier affichage

| | Compressé |
|---|---|
| JavaScript (identique sur toutes les pages) | 171 Ko |
| CSS | 13,5 Ko |
| Accueil, total réseau | **7,8 Mo** (dont 2 vidéos de 3,6 Mo) |
| Leçon, total réseau | 920 Ko |

### Accessibilité (axe-core)

- **8 pages sur 11 : 0 erreur.**
- Jouer : un bouton placé dans un autre bouton (`nested-interactive`, sur `.join`).
- Leçon : un attribut ARIA interdit sur la jauge de niveau (`.level`).
- Carnet : contraste trop faible sur l'étiquette de rareté des cartes (27 éléments).

### Les 7 parcours (4G lente)

| # | Parcours | Objectif | Mesuré | Taps | Verdict |
|---|---|---|---|---|---|
| P1 | Arrivée → 1re vidéo qui joue | < 3 s | La vidéo joue **derrière** l'écran de bienvenue à 2,4 s. Elle n'est **visible** qu'à **7,6 s**, en touchant « Passer » tout de suite. | 1 | ❌ |
| P2 | 3 vidéos d'affilée | 0 écran noir | Vidéo 2 : 0,7 s, pas d'écran noir. Vidéo 3 : **mur payant** (limite de 2 par jour). | — | ⚠️ Impossible en gratuit |
| P3 | Créer une salle → WhatsApp | ≤ 2 taps, < 10 s | Réussi 1 fois sur 3 (1,3 s). **2 fois sur 3, échec** : « Le serveur des salles ne répond pas » après 60 s d'attente. | 2 | ❌ Bloquant |
| P4 | Lien reçu → dans la partie | 1 tap, < 5 s | **8,1 s** jusqu'au plateau. L'ami arrive directement dans la partie. | 1 | ❌ |
| P5 | Partie contre le Fou | 0 coup raté | Toucher 2 cases ✅, glisser ✅. Le Fou répond en ≈ 3 s au niveau 1. | 3 | ✅ |
| P6 | Leçon complète | < 2 min | Départ en 2,4 s, mais **écran noir** et lecteur vidéo natif (voir U5). Suite non mesurée. | — | ⚠️ |
| P7 | Mur payant → comprendre l'offre | < 15 s | 1 tap, offres affichées en 0,8 s. Clair, mais une seule offre (Club) au lieu des 3 du nouveau plan. | 1 | ✅ (à refaire avec 3 offres) |

## 2. Les problèmes, triés par rentabilité (impact ÷ effort)

| ID | Page | Problème | Gravité | Impact | Effort | Score | Correction proposée |
|---|---|---|---|---|---|---|---|
| U1 | Accueil | Un nouveau visiteur subit l'intro animée (≈ 2,6 s) **puis** 3 écrans de bienvenue avant de voir une vidéo : 7,6 s au mieux (capture `P1-arrivee-3s.png`). | Bloquant | 5 | 1 | **5** | Intro réduite à moins de 1 s (ou supprimée). Les 3 écrans remplacés par une bulle discrète **sur la vidéo qui joue déjà** (« Glisse vers le haut »). |
| U5 | Leçon | La vidéo s'affiche en **noir** (pas d'affiche). On voit le **lecteur natif** avec son menu ⋮, qui permet de télécharger. Ses commandes sont cachées sous la barre d'onglets (`lecon-390.png`). | Gênant | 4 | 1 | **4** | Affiche de la leçon, lecteur maison comme dans le fil (sans `controls`, `controlsList="nodownload"`), bouton lecture géant. |
| U6 | Ceintures, Analyse | 2 onglets sur 5 sont des écrans « bientôt » (`ceintures-390.png`). Le visiteur tombe sur du vide. | Gênant | 3 | 1 | **3** | En attendant qu'ils soient construits : l'onglet Ceintures montre la progression réelle (leçons faites, carnet). Analyse est masqué ou remplacé par « Carnet ». |
| U7 | Leçon | 4 choix avant de commencer (Regarder / À toi / ×1 / ×0,5) : plusieurs actions principales sur le même écran. | Gênant | 3 | 1 | **3** | Une seule action, « Regarder la leçon ». La vitesse passe dans un petit réglage. « À toi » apparaît après la vidéo. |
| U2 | Accueil + leçon | Vidéos 1080p de 3,6 Mo, 2 chargées dès l'arrivée → LCP 40 s, page gelée 4,7 s (décodage). | Bloquant | 5 | 2 | **2,5** | Version **720p ≈ 1 Mo** pour téléphone. La suivante n'est préchargée qu'après le début de la courante. L'affiche (image) sert d'élément LCP. |
| U3 | Jouer | **Création de salle peu fiable** : 2 échecs sur 3 en test automatique, après 60 s d'attente. La connexion s'ouvre, se ferme, se rouvre, et la demande se perd. | Bloquant | 5 | 2 | **2,5** | Demande avec accusé de réception, renvoyée automatiquement si la connexion se rouvre, abandon après 8 s avec « Réessayer ». **À confirmer sur ton téléphone.** |
| U4 | Fil vidéo | Surcouche encombrée (`accueil-390.png`) : « Glisse vers le haut » cache les sous-titres, « J'aime / Rejouer » débordent sur l'échiquier, le titre apparaît 2 fois (dans la vidéo et en bas), le filigrane est caché. | Gênant | 4 | 2 | **2** | Colonne d'actions en icônes seules sur fond semi-opaque, titre du bas supprimé (il est déjà dans la vidéo), bulle « Glisse » au-dessus des sous-titres et seulement au 1er passage. |
| U8 | Carnet, Jouer, Leçon | Les 3 erreurs d'accessibilité ci-dessus. | Détail | 2 | 1 | **2** | Contraste de l'étiquette, bouton sorti du bouton, attribut ARIA retiré. |
| U9 | Partout | Un seul fichier JS de 171 Ko compressés : `socket.io` et l'échiquier sont chargés même sur le fil vidéo. | Gênant | 3 | 2 | **1,5** | Découper par page : fil et leçons d'un côté, parties en ligne de l'autre. Objectif ≤ 120 Ko sur le fil. |
| U10 | Fil → mur | Mur payant dès la 3e vidéo (le visiteur est bloqué au bout de ≈ 1 min 30), et il propose le Club alors que le plan prévoit l'offre la moins chère (Élève). | Gênant | 3 | 2 | **1,5** | Appliquer `PLAN-abonnements.md` (Élève sur ce mur). Voir la question 2. |
| U11 | Partie entre amis | L'ami attend 8,1 s avant de voir le plateau (objectif < 5 s). | Gênant | 3 | 3 | **1** | Avec U9 : page partie légère, connexion au serveur lancée dès l'ouverture, plateau affiché tout de suite en « connexion… ». |
| U12 | Partout | Aucun squelette de chargement, aucun bandeau « hors ligne », aucun composant commun (Bouton, Carte, Sheet, Toast). | Gênant | 3 | 3 | **1** | Phase 2 (système de design) + phase 6 (5 états). |
| U13 | Code | CSS en couches (184 couleurs en dur, 12 sélecteurs en double), code mort (`Home.jsx`, `School.jsx`, `/creer`, `/rejoindre`). | Détail (pour toi), gênant pour la suite | 2 | 2 | **1** | Phase 2 : tokens uniques, suppression du code mort. |
| U14 | Menus de partie | Emoji utilisés comme icônes (🏳️ 🚪 📤) à côté d'icônes dessinées. | Détail | 1 | 1 | **1** | Icônes du même jeu partout. |
| U15 | Ordinateur | Le fil est une colonne étroite au milieu d'un grand vide (`accueil-1440.png`). | Détail | 2 | 3 | **0,7** | Plus tard : texte de la leçon et carnet à côté de la vidéo. |
| U16 | Marque | Logo et vidéos encore en noir et or alors que le site est vert club. Les vidéos sont **en cours de rendu** en vert. | Détail | 2 | 1 | — | Les vidéos se règlent toutes seules. Pour le logo : voir la question 3. |

## 3. Les 5 états de chaque écran (aujourd'hui)

| Écran | Chargement | Vide | Erreur | Hors ligne | Succès |
|---|---|---|---|---|---|
| Fil vidéo | affiche ✅ | — | ❌ (rien si la vidéo ne charge pas) | ❌ | ✅ (like, carte de fin) |
| Leçon | ❌ écran noir | — | ❌ | ❌ | ✅ (case verte, carte gagnée) |
| Jouer / salle | ⚠️ spinner dans le bouton | — | ⚠️ message, mais après 60 s | ❌ | ✅ |
| Partie entre amis | ❌ | — | ⚠️ | ⚠️ reconnexion automatique, pas de bandeau | ✅ |
| Contre le Fou | ✅ (« le Fou réfléchit ») | — | — | ✅ (marche hors ligne) | ✅ |
| Carnet | — | ✅ le Fou + bouton | — | ✅ (local) | ✅ |
| Ceintures / Analyse | — | ⚠️ « bientôt » | — | — | — |
| Moi / Tarifs | — | ✅ | ⚠️ connexion désactivée | — | ✅ |

### Après la refonte (branche `refonte-ui`, 6 décembre 2026)

Partout : bandeau **hors ligne** (`OfflineBanner`) et **squelette** pendant le chargement d'une page (`PageSkeleton`).

| Écran | Chargement | Vide | Erreur | Hors ligne | Succès |
|---|---|---|---|---|---|
| Fil vidéo | ✅ affiche + squelette de l'échiquier du quiz | — | ✅ « La vidéo ne charge pas » + Réessayer (après l'essai en 1080p) | ✅ bandeau | ✅ cœur, carte de fin, compte à rebours |
| Leçon | ✅ affiche + grand bouton lecture | ✅ leçon introuvable : le Fou + lien vers toutes les leçons | ✅ « La vidéo ne charge pas » + Réessayer | ✅ bandeau | ✅ case verte, carte gagnée |
| Jouer / salle | ✅ « Création de la salle… », puis « le serveur se réveille » | — | ✅ message humain après 3 essais automatiques | ✅ bandeau | ✅ code + WhatsApp |
| Partie entre amis | ✅ plateau affiché pendant la connexion | — | ✅ « Partie introuvable » + retour | ✅ bandeau, reconnexion et retour dans la salle automatiques | ✅ sons, fin de partie |
| Contre le Fou | ✅ « le Fou réfléchit » | — | — | ✅ marche hors ligne | ✅ |
| Carnet | ✅ squelette de page | ✅ le Fou + bouton | — | ✅ (local) | ✅ |
| Ceintures | ✅ squelette de page | ✅ ceinture blanche + prochaine leçon | — | ✅ (local) | ✅ barre de progression |
| Moi / Tarifs | ✅ squelette de page | ✅ | ⚠️ connexion pas encore activée (bouton désactivé + explication) | ✅ bandeau | ✅ |

Reste à faire : examens de ceinture (célébration), analyse des parties (écran d'attente « Partie 12 / 50 »).

## 4. Les 10 corrections que je recommande en priorité

1. **U1 · Première vidéo en moins de 3 s** : intro courte et bienvenue intégrée à la vidéo. C'est l'objectif business n°1.
2. **U3 · Rendre la création de salle fiable** : si elle échoue chez les vrais joueurs, c'est la fonction phare qui casse.
3. **U2 · Vidéos 720p légères + préchargement intelligent** : l'accueil passe de 7,8 Mo à environ 2 Mo, la page ne gèle plus.
4. **U5 · Leçon sans écran noir ni lecteur natif.**
5. **U7 · Une seule action pour lancer une leçon.**
6. **U4 · Désencombrer le fil** : les sous-titres et l'échiquier toujours lisibles.
7. **U6 · Plus d'onglets vides** : Ceintures montre ta vraie progression.
8. **U10 · Murs payants conformes à `PLAN-abonnements.md`** (fait en même temps que les abonnements).
9. **U9 + U11 · Découper le code** : fil plus léger, ami dans la partie en moins de 5 s.
10. **U8 · Les 3 erreurs d'accessibilité** : 30 minutes de travail, score 100 partout.

Ensuite, phase 2 : système de design et composants communs (U12, U13, U14).
