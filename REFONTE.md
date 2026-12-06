# Fou du Roi — Refonte du design : vidéos en swipe + site clair

> À faire AVANT les fonctionnalités « Analyse de parties » et « Ceintures ».
> Lis tout, puis construis dans l'ordre de la section 7, en me faisant tester chaque étape sur iPhone.

## 1. Les problèmes actuels

1. **Les vidéos ont l'air de fichiers téléchargés** posés sur la page, pas d'une vraie appli vidéo.
2. **On ne comprend pas où aller** : il manque des chemins évidents. Il n'y a même pas de bouton clair « Créer une salle ».

Objectif : quelqu'un qui arrive pour la première fois sait quoi faire **en 3 secondes**, sans explication.

## 2. Le fil vidéo (comme TikTok / Reels)

### Comportement
- Vidéos **verticales 9:16**, en plein écran sur téléphone (colonne centrée sur ordinateur).
- **Swipe vers le haut** = vidéo suivante, **vers le bas** = précédente. Une vidéo à la fois, qui se cale parfaitement (scroll-snap).
- **Lecture automatique** quand la vidéo est à l'écran, pause quand elle sort. Démarre en muet, et un tap active le son (règle obligatoire des navigateurs). Une fois le son activé, il le reste pour les vidéos suivantes.
- Tap = pause / lecture. Barre de progression fine en bas.
- **Aucune barre de lecteur classique, aucun bouton de téléchargement, aucun menu du navigateur** :
  `<video playsinline muted autoplay preload="metadata" controlsList="nodownload" disablePictureInPicture>` sans l'attribut `controls`, avec nos propres boutons.
- **Fluidité** : la vidéo suivante est préchargée pendant qu'on regarde l'actuelle. Une image d'aperçu (poster) s'affiche instantanément, jamais d'écran noir.
- Sur la droite (comme TikTok) : ❤️ J'aime, 🔖 Ajouter au carnet, ↗️ Partager, ♟️ **Jouer la position**.
- En bas : titre de la leçon + ceinture concernée.

### La vidéo qui s'arrête et te fait jouer
Au moment « À toi de jouer », la vidéo se fige, un échiquier monte depuis le bas (moitié de l'écran) avec la position.
Le joueur trouve le coup → l'échiquier redescend et la vidéo reprend. S'il se trompe, le Fou donne un indice, puis la réponse au 3e essai.

### Le mur payant
- **Les 2 premières vidéos sont gratuites.** Au swipe vers la 3e : la vidéo apparaît floutée et en pause, avec par-dessus la carte Club :
  « Tu veux la suite ? Rejoins le Club — 7 jours gratuits » + bouton + « Revenir demain gratuitement ».
- Le compteur gratuit **se remet à zéro chaque jour** → la personne revient demain au lieu de partir pour toujours.
- Les membres du Club swipent sans limite.
- Tant que le paiement n'est pas branché : interrupteur de test « Club : oui / non ».

### Hébergement des vidéos (important pour la fluidité)
Vercel n'est pas fait pour servir beaucoup de vidéo. Ordre de préférence :
1. **Pour démarrer (gratuit)** : fichiers MP4 optimisés sur **Cloudflare R2** (stockage gratuit jusqu'à une certaine limite et sortie de données gratuite — vérifier les conditions actuelles sur le site de Cloudflare avant de créer le compte).
   Encodage : H.264, 720×1280, débit ~2 Mb/s, option `+faststart` (la vidéo démarre avant d'être entièrement chargée), une image poster JPG par vidéo.
2. **Si ça saccade quand il y a du monde** : passer à un service de streaming vidéo (Bunny Stream, Cloudflare Stream ou Mux) qui adapte la qualité à la connexion. C'est payant : me montrer les prix à jour avant de choisir.

Le système qui fabrique déjà les vidéos TikTok/Insta sort du 9:16 → réutiliser ces versions pour le fil.

## 3. La navigation : une barre en bas, toujours visible

5 onglets avec icône + mot (sur téléphone en bas, sur ordinateur à gauche) :

| Onglet | Contenu |
|---|---|
| 🎬 **Vidéos** | Le fil en swipe. C'est la page d'accueil. |
| ♟️ **Jouer** | Créer une salle, rejoindre, jouer contre le Fou. |
| 🥋 **Ceintures** | Ma ceinture, mes barrettes, prochain examen. |
| 🔍 **Analyse** | « Donne-moi ton pseudo, je te dis pourquoi tu perds. » |
| 👤 **Moi** | Profil, carnet de pièges, abonnement. |

L'onglet actif est bien visible. Jamais plus de 2 taps pour aller n'importe où.

## 4. La page « Jouer »

Trois grosses cartes, l'une sous l'autre, avec une phrase chacune :

1. **Créer une salle** — « Joue avec un ami. Tu reçois un code à lui envoyer. »
   → **Un seul tap** : la salle est créée tout de suite (5 minutes, couleurs au hasard par défaut).
   Écran suivant : le code en très gros (ex. **4821**), bouton **Envoyer sur WhatsApp** (message tout prêt avec le lien), bouton **Copier le code**, et « En attente de ton ami… » avec une petite animation du Fou.
   Les réglages (temps, couleur) sont dans un petit lien « Changer les réglages », pas avant.
2. **Rejoindre une salle** — « Ton ami t'a donné un code ? »
   → 4 grandes cases pour les chiffres, le clavier numérique s'ouvre tout seul, on entre dans la partie dès le 4e chiffre (pas de bouton « Valider »).
3. **Jouer contre le Fou** — « Entraîne-toi contre le robot, à ton niveau. »
   → Choix du niveau avec le visage du Fou qui change (de « endormi » à « diabolique »).

Le lien d'invitation `/salle/4821` ouvert par l'ami le fait entrer **directement** dans la partie.

## 5. Règles de clarté (pour tout le site)

- **Une action principale par écran**, en gros bouton. Le reste est secondaire et plus discret.
- Des mots simples : « Créer une salle », pas « Nouvelle session multijoueur ».
- Chaque page a un titre qui dit où on est.
- Jamais de page vide : s'il n'y a rien (pas de parties, pas de pièges), le Fou explique quoi faire avec un bouton.
- Première visite : 3 écrans maximum (« Regarde, Joue, Gagne ta ceinture »), qu'on peut passer, puis direct sur le fil vidéo.
- Mobile d'abord : tout se fait au pouce, boutons d'au moins 44 px, rien qui dépasse de l'écran.

## 6. Style visuel

- Sombre, moderne, couleurs de la marque Fou du Roi (garder le logo et le personnage du Fou).
- Transitions courtes et douces entre les pages (moins de 300 ms), rien qui clignote.
- Le Fou apparaît souvent (états vides, attente, mur payant, examens) : c'est la personnalité du site.

## 7. Ordre de construction

1. La barre de navigation + les 5 pages vides avec leur titre.
2. La page « Jouer » avec **Créer une salle** en un tap, rejoindre par code, partage WhatsApp.
3. Le fil vidéo en swipe (lecture auto, préchargement, sans lecteur classique), avec les vidéos actuelles.
4. Réencodage des vidéos (9:16, faststart, posters) + hébergement R2.
5. La vidéo qui s'arrête et fait jouer.
6. Le mur payant à la 3e vidéo + remise à zéro quotidienne.
7. L'écran de première visite.

## 8. C'est réussi quand…

- Sur iPhone, on swipe 10 vidéos d'affilée sans écran noir ni saccade, avec du 4G normal.
- Aucune vidéo ne peut être téléchargée par un appui long ou un menu.
- **Test des 3 amis** : je donne mon téléphone à 3 personnes qui ne connaissent pas le site, sans rien dire.
  Chacune doit réussir à créer une salle ET à regarder une vidéo en moins de 30 secondes. Sinon, on corrige ce qui les a bloquées.
