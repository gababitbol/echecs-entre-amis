# Fou du Roi · la marque

## L'idée
Le « fou du roi », c'est à la fois **le fou** (la pièce d'échecs) et **le bouffon du roi** : malin, drôle, qui
fait tomber les grands. C'est exactement le ton des leçons : des coups surprenants qui piègent l'adversaire.

**Promesse :** apprendre les échecs en 1 minute par jour.
**Public :** débutants et joueurs moyens francophones (ados, adultes, parents).

## Logo
- Symbole : un fou d'échecs doré coiffé d'un bonnet de bouffon (`client/public/brand/mark.svg`).
- Icône (réseaux, téléphone) : `client/public/brand/icon-1024.png` (aussi en 512, 192 et 180).
- Image de partage (liens sur WhatsApp, Insta, etc.) : `client/public/brand/og.png` (1200×630).

## Le Fou (le personnage de la marque)
Pour le public, il s'appelle **le Fou** : c'est lui, « Fou du Roi ». *Pico* n'est qu'un nom de code dans les fichiers.
Il est sur le site, dans les vidéos, sur les réseaux et (bientôt, avec ton OK) dans le logo.
Source unique du dessin : `marque/lutins/gen.mjs` (personnage B). Images : `marque/lutins/png/B-*.png`,
planche des expressions : `marque/lutins/png/B-expressions.png`. On ne le redessine jamais à la main : on part de ce fichier.

### Apparence exacte (grille 400 × 400)
| Partie | Forme | Couleur |
|---|---|---|
| Tête | un cercle (rayon 96), c'est 55 % de sa hauteur : grosse tête, petit corps | peau `#ffd8b5` |
| Contour | trait partout, épaisseur 6 (1,5 % de la hauteur), bouts ronds | vert très foncé `#17301f` |
| Yeux | 2 grands ovales blancs (rayon 28, écart 80 entre les centres), grosse pupille + 2 reflets blancs | blanc `#ffffff`, pupille `#17301f` |
| Sourcils | épais (10), très mobiles : ils portent l'expression | `#17301f` |
| Joues | 2 ovales roses sous les yeux | `#ff8a9a` (75 % d'opacité) |
| Taches de rousseur | 3 points par joue | `#d98a5f` |
| Oreilles | longues oreilles d'elfe à l'horizontale, aussi longues que le rayon de la tête | peau, creux `#f3b88f` |
| Chapeau | calotte moitié vert (gauche) / moitié or (droite), 2 pointes qui retombent sur les côtés, un grelot au bout de chacune | vert `#1fbf5b`, or `#ffc629` |
| Bord du chapeau | bande en zigzag | or clair `#ffe27a` |
| Grelots | ronds, fente noire, reflet | or `#ffc629`, reflet `#ffe27a` |
| Collerette | zigzag sous le menton | or `#ffc629` |
| Tunique | petit trapèze avec un losange au centre | vert `#1fbf5b`, losange or |
| Jambes, chaussures | jambes courtes, chaussures pointues recourbées | vert foncé `#0e8a3e`, chaussures or |
| Bouche, langue | bouche `#7a1f2b`, langue `#ff5d73` ; larmes et gouttes `#5ec8ff` | |

Proportions : hauteur totale ≈ 3,7 rayons de tête (des grelots aux chaussures). Le chapeau bouge avec l'humeur :
pointes dressées quand il est choqué, tombantes quand il est déçu ou endormi.
En tout petit (icône, bulle), on ne garde que **la tête, le chapeau et les grelots** sur une pastille vert nuit `#0f1f19` cerclée d'or.

### Personnalité
Moqueur, malin, attachant, jamais méchant. C'est le bouffon qui débarque, charrie le coup (pas la personne) et
fait rire ; il est aussi le premier à applaudir un beau coup. Hugo, c'est le prof qui explique ; le Fou, c'est le
bouffon qui commente.

### Ses 8 expressions
| Expression | Quand | Signes |
|---|---|---|
| Moqueur | une gaffe, un piège qui marche | un sourcil levé, paupières mi-closes, sourire en coin, bout de langue |
| Choqué | un coup incroyable, un sacrifice | yeux énormes, petites pupilles, bouche en O, pointes du chapeau dressées, bras en l'air |
| Mort de rire | le mat, la chute du piège | yeux en ^^, grande bouche ouverte, larmes de rire |
| Fier | une victoire, un diplôme | yeux fermés contents, grand sourire, étoiles |
| Déçu | une défaite, un mat raté | paupières lourdes, sourcils tristes, bouche à l'envers, bras qui pendent |
| Concentré | un examen, un calcul | yeux plissés, sourcils froncés, bout de langue, goutte |
| Encourageant | après des défaites, un nouvel essai | clin d'œil, sourire ouvert, bras levés, étoiles |
| Endormi | rien à faire, écran vide | yeux fermés, petite bouche en o, « Z z z », bras qui pendent |

### Phrases fétiches
« Par mes grelots ! » (sa signature, au plus 1 fois sur 4) · « C'est quoi ce coup ?! » · « Gourmand… » ·
« Rideau ! Ha ha ! » · « Coincé ! » · « Propre. Rien à dire. Ça m'énerve. » · toutes ses répliques : `TEXTES-FOU.md`.

### Sa voix
Voix ElevenLabs **« Fou du Roi »**, ID `oAwrB974OJ2aV5vrol6O` (aiguë, un peu éraillée, accent parisien, ricane).
Hugo (`3Tp5mYhT9wrfnry9pzvV`) garde les explications. « Par mes grelots ! » utilise toujours le clip
`videos/voix-fou/par-mes-grelots.mp3` : la prise d'origine de la voix 2, fluide et lancée d'un coup (« parmé grelots »),
extraite de `videos/voix-fou/brut/2-2.mp3`. La bulle à l'écran écrit « Par mes grelots ! ». Pas de prise ralentie.

### Sa place dans chaque vidéo (règle du 7 déc. 2026)
45 % des gens partent dans les 3 premières secondes : ils doivent voir le Fou avant. Dans **toutes** les vidéos :
1. **Dès l'accroche** (image 0, il parle à 0,35 s) : une réplique moqueuse sur le piège, avec sa voix, avant la phrase d'Hugo.
   Exemple (Légal) : « Tu vas offrir ta dame ?! T'es complètement fou ! ». Script : `vivant.fouAccroche` = { texte, tete, cote, voix }.
2. **Au moins une fois au milieu** (ex. « C'est quoi ce coup ?! » sur un coup bizarre de l'adversaire).
3. **À la fin** (ex. « Rideau ! Ha ha ! » sur le mat).
Le titre de la leçon arrive juste après sa réplique d'accroche. Modèle : `videos/out/modele-v6/mat-de-legal-short.mp4`.

### Les 4 règles d'or (ce qu'il ne fait jamais)
1. Il ne se moque jamais de la personne : seulement du coup.
2. Il ne fait pas que se moquer : il félicite aussi les beaux coups.
3. Pas de moquerie pendant un examen ni après 3 défaites d'affilée : là, il encourage.
4. Rien de vulgaire, rien sur le corps, l'origine, la religion ou l'intelligence.

Et pour le dessin : il ne cache jamais l'échiquier ni les sous-titres (dans les vidéos, il vit dans la bande du haut).

## Couleurs
| Rôle | Couleur |
|---|---|
| Fond | `#14161b` (presque noir) |
| Cartes | `#1d2027` |
| Or (marque, boutons) | `#e0b15a` / `#f0b44c` |
| « Toi » dans les vidéos | or `#f0b44c` |
| « Adversaire » dans les vidéos | bleu `#60a5fa` |
| Erreur | rouge `#ef4444` |
| Bon coup | vert `#22c55e` |
| Échiquier | crème `#e7dcc7` + ardoise `#7c8ca3` |

## Polices
- Titres : **Poppins** (800). Texte : police système.

## Ton
- On tutoie. Phrases courtes. Du suspense (« Regarde bien… »), jamais de jargon sans l'expliquer.
- On n'invente jamais de chiffres ni d'avis : on montre les vraies vidéos.

## Kit réseaux sociaux (à copier quand tu crées les comptes)
- **Pseudo :** `@fouduroi.echecs` (sinon `@lefouduroi` ou `@fouduroi_echecs`, le même partout)
- **Nom affiché :** Fou du Roi · Échecs
- **Photo de profil :** `client/public/brand/profile-1080.png` (faite pour le rond Insta/TikTok)
- **Bio Instagram :**
  > ♟️ Apprends les échecs en 1 min par jour
  > 🪤 Pièges, mats rapides, parties de légende
  > 🧩 Un défi chaque matin, la réponse à 18 h
- **Bio TikTok (80 caractères max) :**
  > ♟️ Les échecs en 1 min par jour
  > 🧩 Défi à 10 h, réponse à 18 h
- **Kit à ouvrir sur le téléphone :** https://claude.ai/artifact/X1cyTmGU3wLfez5gtjN7ZR (photo + textes à copier)
- **Lien en bio :** l'adresse du site une fois en ligne (Render).
- **Rythme :** 2 posts par jour (défi 10 h, vidéo 18 h), ordre conseillé dans `videos/out/posts.json` (champ `rang`).

## Accroche de 6 s (modèle v7, 7 déc. 2026)
- Chaque vidéo réseaux commence par une accroche de 6 s : **STOP !** par défaut (le Fou surgit, « Ne prends PAS … ! », la case piégée clignote), ou **La fin d'abord** (le mat, tampon « ÉCHEC ET MAT », rembobinage, « On rembobine ? »).
- Réglage : `vivant.accroche6s` dans `videos/scripts/<id>.json` (`type` = `stop` ou `fin`, `stop` = la phrase du STOP), ou `--accroche=stop|fin` dans `build-timeline.mjs --short`. Voix du STOP : `videos/public/voices-fou/<id>/stop.mp3`.
- Règles : ça bouge dès l'image 0, son fort à 0 s, le Fou en grand dès l'image 0, 6 mots max par écran, une question ou une promesse visible à 4 s, aucune fausse statistique.
- Aucun texte ne sort de l'écran : `python3 tools/verif-textes.py "<id>-short:0-179"` (depuis `videos/`) doit dire OK.
- Test en cours : STOP ! (Fried Liver, 9 déc. 18 h) contre La fin d'abord (Blackburne, 10 déc. 18 h). On compare le taux de swipe des 3 premières secondes après 48 h ; la gagnante devient la règle ici.

### Banque d'accroches (7 déc. 2026)
- Plus d'accroche unique : 9 accroches en rotation (jamais deux fois de suite, au plus 1 fois sur 5). Suivi et classement hebdo dans RELAIS.md.
- Transition en 3 temps : tout se fige et le Fou dit « On rembobine ! » seul ; puis disque à l'envers + l'échiquier fait un tour, les pièces reviennent, ◀◀ ; puis fondu vers la leçon, la musique repart, Hugo enchaîne.
