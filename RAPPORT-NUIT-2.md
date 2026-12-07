# Rapport de nuit 2 — 6-7 décembre 2026 (branche refonte-ui)

Rien n'a été fusionné dans `main`. Le site public et `videos-v1` n'ont pas changé. Je n'ai touché ni à Metricool, ni à Stripe, ni à Cloudflare, ni à un compte.

## 1. Vidéo d'exemple refaite (à valider)

**Fichiers** dans `videos/out/exemple-v2/` :
- `mat-de-legal-short.mp4` : version réseaux, 41 s, voix Hugo.
- `mat-de-legal.mp4` : version site en 1080p, 92 s, voix Vivienne.
- `mat-de-legal-720.mp4` : version site en 720p.

- **A. Début lent**
  - La position reste immobile pendant que la voix pose le contexte : « Tu as les blancs. Dans quelques coups, tu vas offrir ta dame. Si les noirs la prennent… ils sont mat en deux coups. »
  - Le titre est en très gros en haut. L'enjeu s'écrit en gros en bas, au rythme de la voix, et finit par « MAT EN 2 COUPS », ce qui se comprend même sans le son.
  - Aucun coup n'est joué avant la fin de la phrase. Les coups importants restent au moins 1,9 s à l'écran (2,6 s pour le coup du piège dans la version courte).
- **B. Le Fou débarque**
  - C'est maintenant un vrai personnage de bouffon vert et or, haut de 720 px (plus d'un tiers de l'écran).
  - Il entre en sautant depuis le côté, avec un bruit. Il dit sa phrase dans une grande bulle, puis repart en sautant.
  - Il apparaît 3 fois, avec 3 expressions : choqué (« Il lâche sa dame ?! »), moqueur (« Gourmand… »), mort de rire (« Rideau ! Ha ha ! »).
- **C. Fonds** : un décor bien différent pour chaque phase.
  - Accroche : rayures et projecteur doré.
  - Explication : tapis de club vert.
  - Piège : nuit verte avec des rayons d'or qui tournent.
  - À toi de jouer : vert vif et or, avec des anneaux.
  - Mat : explosion d'or.
  - Fin : bandeau or en biais.
- **D. Mise en page**
  - Le plateau est plus grand (1 040 px au lieu de 960) et il y a moins de vide en haut et en bas.
  - Gros textes aux moments forts : « PIÈGE ! » et « LA DAME EST EMPOISONNÉE ».
- **E. Qualité**
  - Les vidéos sont en vraie 1080×1920 à 30 images par seconde.
  - Version réseaux : CRF 18 et son AAC 192 kb/s.
  - Version site : 1080p (4,5 Mb/s) et 720p (1,9 Mb/s).
  - J'ai vérifié 3 images en taille réelle avant le rendu : texte, pièces et Fou sont nets.
  - Le lecteur du site choisit la 720p si la connexion est lente ou en mode « économie de données ». Il repasse aussi en 720p si la vidéo cale plus de 2,5 s.
- **F. Voix**
  - 19 extraits gratuits du même texte (avec de vraies pauses) sont dans `videos/voix-extraits/`. La voix Andrew Multilingual était en panne cette nuit.
  - Mon choix pour le site est **Vivienne Multilingual**. Je ne peux pas écouter : c'est un choix sur la réputation de ces voix, pas sur mon oreille. Dis-moi un autre nom si tu préfères.
  - Les phrases ont maintenant de vraies pauses entre elles (0,45 s).
  - Hugo (ElevenLabs) sur la version réseaux : **coût réel 309 crédits** pour une vidéo (budget : 8 000).

## 2. Salles entre amis
- À la création d'une salle, deux cases : « Fou commentateur » et « Partie avec jokers ».
- L'ami voit ce que tu proposes et coche à son tour. **Une option n'est active que si les deux l'ont cochée**, et seulement avant le 1er coup.
- Fou commentateur : il commente le match pour les deux, à la façon d'un commentateur sportif (« Par mes grelots ! Mat des blancs ! »). 70 nouvelles répliques, 10 par situation, sont dans TEXTES-FOU.md.
- Jokers en salle : le même bouton que contre le bot, avec les mêmes 3 crans.
- En partie, la bulle du Fou est maintenant en bas de l'écran : elle ne cache plus l'horloge.
- **Bug corrigé (il existait déjà)** : la personne qui ouvrait le lien pouvait rester bloquée sur « Connexion perdue » sans pouvoir jouer.

## 3. Jokers : détecteurs tactiques
- Fourchette, clouage, mat du couloir et attaque double sont maintenant reconnus.
- Le joker relie un coup gagnant à la carte du carnet qui a le même motif. Exemple : une fourchette rappelle « Fried Liver ».
- 7 tests vérifient ces détecteurs. Les mêmes détecteurs serviront à l'analyse des parties.

## 4. Le Fou analyse tes parties (/analyse)
- Tu tapes ton pseudo chess.com ou Lichess. Le site récupère tes dernières parties, et Stockfish les analyse **dans ton navigateur** (rien à payer côté serveur).
  - Si tu fermes la page, l'analyse reprend où elle en était.
- Le rapport donne :
  - ta précision et tes gaffes, erreurs et imprécisions par partie ;
  - **tes 3 erreurs qui reviennent**, parmi 9 détecteurs, avec un exemple sur l'échiquier ;
  - tes meilleures et tes pires ouvertures, chacune reliée à une leçon.
- Exercices : les positions que tu as ratées dans tes propres parties. Elles reviennent les jours suivants, comme le carnet.
- En Gratuit, on voit l'erreur n° 1. Les erreurs 2 et 3 sont floutées, avec « Débloquer » vers Maître.
- Le rapport dit aussi : « avec ton niveau, tu peux enchaîner les examens jusqu'à la ceinture X ».
- Testé sur hikaru (chess.com, 10 parties en 7 s) et DrNykterstein (Lichess, 4 s).

## 5. Ceintures (refaites selon PLAN-ceintures)
- 7 ceintures × 4 modules (= 4 barrettes) couvrent les 42 leçons. Une barrette = les leçons du module regardées **et** réussies une fois.
- **On gagne une ceinture à l'examen**, plus automatiquement. L'examen a 3 épreuves :
  - 10 positions de 90 s, il en faut 8 ;
  - une partie contre le Fou (ceinture blanche : mater avec roi + dame) ;
  - à partir de la verte, une question piège.
- Les 107 positions d'examen ont été vérifiées par Stockfish : un seul bon coup, ou un mat unique.
- Si l'examen est raté, on peut le repasser 24 h plus tard. La page d'échec propose 3 leçons pour s'entraîner.
- Examen réussi = un diplôme :
  - c'est une image 1080 × 1350 avec ton nom et un numéro unique ;
  - tu peux le partager sur WhatsApp, sur Instagram (image) ou par lien ;
  - le lien public /diplome/… s'ouvre sans compte.
- Blanche et jaune sont gratuites ; les examens orange à noire demandent le Club.

## Tests
**34 tests sur 34 passent** : parcours, droits, jokers, salle à deux, détecteurs, analyse et ceintures.
- Les 2 anciens tests des ceintures ont été réécrits pour le nouveau modèle à examen.
- Le build passe, et le contrôle des couleurs et espacements est à 0 / 0 / 0.
- Accessibilité (axe) : **0 violation sur 15 écrans**, en thème sombre et en thème clair. L’examen et le diplôme public sont inclus.

## Aperçu (pas en production)
https://fou-du-ank9urek7-namespark-baby.vercel.app (connexion Vercel demandée : c'est un aperçu protégé).
- /api/parties répond bien sur l'aperçu.
- Le site public, main et videos-v1 n'ont pas été touchés.

## À décider par toi
- **Base de puzzles Lichess** (gratuite, CC0, environ 250 Mo) : elle donnerait des positions d'examen bien plus variées que celles tirées des leçons. Je ne l'ai pas téléchargée sans ton OK.
- Pas encore faits :
  - le tableau Famille ;
  - les comptes (lien magique) ;
  - l'image d'aperçu WhatsApp du diplôme (il faut une fonction serveur) ;
  - la flamme de série ;
  - la vérification à la main de 10 cas par détecteur.
- L'ancienne page ceintures (BeltsPage dans Tabs.jsx) n'est plus utilisée. Je la supprime si tu veux.

## Relecture Codex (gpt-6-astra, 7 déc. à 4 h 26)
Codex avait dépassé son quota 3 fois, d'où la relecture à 4 h 26. **Verdict : REVISE, 18 points.** 16 sont corrigés, 1 est corrigé en partie, 1 est refusé :
- **R01** : en Gratuit, le carnet s'arrête à 3 cartes, alors que la ceinture blanche demande 6 leçons. La réussite d'une leçon compte maintenant même sans carte.
- **R02** : en revanche, l'accord jokers ou Fou d'un joueur passait à l'autre. Chaque accord suit maintenant son joueur (+ un test).
- **R03** : `render-all.mjs` sans `--out` oubliait la leçon demandée et relançait le rendu de tout le catalogue. C'est corrigé.
- **R04/R05** : /api/parties fait maintenant une seule récupération à la fois, avec 20 demandes en attente au maximum. Deux demandes pour le même joueur ne font qu'un appel. Il y a un délai de 20 s, et le cache garde 200 joueurs au maximum.
- **R06** : l'examen vérifie l'accès au moment de commencer. Un examen fini dans un autre onglet annule celui-ci.
- **R07** : l'examen n'utilise plus de positions de la ceinture suivante. La blanche a donc 9 positions, et il en faut 8 (80 %).
- **R08** : appuyer deux fois sur le joker pendant que Stockfish calcule coûtait 2 jokers. C'est corrigé en salle et contre le robot.
- **R09** : chaque analyse a son propre jeton, donc « Arrêter » coupe vraiment la récupération des parties.
- **R10** : le cache des analyses tient compte de la couleur du joueur.
- **R11** (en partie) : Stockfish calcule maintenant les notes que Lichess ne donne pas, et le meilleur coup dès l'imprécision.
- **R13** : jouer un autre mat en 1 que celui du moteur n'est plus compté comme un « mat raté » (+ un test).
- **R14** : pour une « partie gagnée qui s'envole », le coup qui fait chuter la note peut maintenant être le premier.
- **R15/R16** : le programme d'exercices du jour est gardé. Le rouvrir ne donne plus 3 exercices gratuits de plus. En Gratuit, seule l'erreur n° 1 sert aux exercices. Les exercices ont leur propre banque : un nouveau rapport ne les efface plus.
- **R17** : passer en 720p ne change plus la source de la vidéo en cours, seulement celle des suivantes.
- **R18** : `npm run dev` transmet maintenant /api au serveur.
- **Refusé, R12** : une note qui passe de +18 à +11 reste gagnante. La borne ±1000 est voulue, comme sur Lichess où la précision suit les chances de gain.

**Après corrections : 36 tests sur 36.** Le build passe, et les contrôles de couleurs et d'espacements sont à 0 / 0 / 0. Les corrections n'ont pas été relues par Codex une 2e fois : la consigne prévoyait une seule relecture.
