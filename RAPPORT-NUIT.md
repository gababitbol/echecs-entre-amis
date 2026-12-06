# Rapport de nuit — 6 décembre 2026 (branche refonte-ui)

Rien n'a été fusionné dans `main`, le site public n'a pas changé, et je n'ai touché à aucun compte. Seule la vidéo d'exemple a été rendue.

**Aperçu iPhone :** https://fou-du-eontq5whj-namespark-baby.vercel.app (il faut être connecté à Vercel)

## Ce qui est fait

1. **Répliques du Fou** : 182 répliques dans [TEXTES-FOU.md](TEXTES-FOU.md), au moins 10 par situation.
   - J'ai fait tes 6 remplacements et gardé telles quelles celles que tu voulais garder.
   - Le Fou parle contre le bot et dans les leçons. Il parle aussi sur les murs payants, dans le carnet vide, sur les erreurs, et pour le salut du matin ou après une absence.
   - Il réagit à : gaffe, beau coup, mat raté, mat, pièce en prise, roque oublié, dame sortie trop tôt, temps qui file, victoire, défaite.
   - Les gaffes et les mats ratés sont repérés avec Stockfish.
   - Réglage dans Moi → Réglages → « Le Fou » : Bavard, Normal, Discret ou Muet.
   - « Par mes grelots ! » revient au plus 1 fois sur 4 interventions. Jamais la même réplique deux fois dans une partie.
   - Après 3 défaites d'affilée, le Fou ne se moque plus : il encourage.
2. **Page abonnements pensée pour l'iPhone** :
   - Un sélecteur Élève | Club | Maître, avec le badge « Le plus choisi » sur Club.
   - Une seule grande carte qu'on peut swiper. Elle montre ce que la formule ajoute à celle d'avant.
   - Famille s'ouvre dans une fenêtre du bas. Gratuit est une simple ligne.
   - « Comparer toutes les formules » ouvre un tableau à 3 colonnes.
   - Sur ordinateur : 3 cartes côte à côte.
   - Tout le texte fait au moins 16 px et tous les boutons au moins 44 px.
3. **Vidéo d'exemple du mat de Légal** (à valider avant tout re-rendu) :
   - Fichiers : `videos/out/exemple-vivant/mat-de-legal.mp4` (site, 90 s) et `mat-de-legal-short.mp4` (réseaux, 39 s).
   - Accroche différente dans les 2 premières secondes : une question pour le site, un panneau « STOP » pour les réseaux.
   - Nouvelle fin « Question piège » : elle fait partie de 15 fins qui tournent, jamais deux fois la même d'affilée.
   - Le fond change selon la phase, en vert puis en or. Le plateau bouge en continu et il y a des paillettes.
   - Le Fou réagit dans le coin (« Il lâche sa dame ?! », « Rideau ! »), avec des effets sonores.
   - Texte réécrit en français parlé, avec l'humour du Fou.
4. **Carnet de jokers** :
   - Une carte est gagnée à la 1re réussite après la leçon. Sa maîtrise va de 1 à 3 étoiles, gagnées sur des jours différents.
   - Jokers par jour : Gratuit 3, Élève 5, Club 10, Maître illimités. Ils reviennent à minuit, heure de Paris.
   - Le bouton Joker remplace l'ancien « Indice » gratuit. Il brille quand le piège d'une de tes cartes est sur l'échiquier, ou quand Stockfish voit une occasion à +200 ou un mat.
   - 3 touchers = 1 seul joker : d'abord « Psst… ça me rappelle ta carte X », puis la pièce s'allume, puis la flèche.
   - Après un joker, la réussite suivante sur cette carte ne donne pas d'étoile.
   - Plus de jokers : le Fou charrie et propose la formule qui en donne plus.
   - La ligne « Jokers par jour » est dans les tarifs.
5. **Comment ça marche** (textes dans [TEXTES.md](TEXTES.md)) :
   - À la 1re ouverture d'un écran, une bulle du Fou explique à quoi il sert. Elle ne revient plus.
   - Un « ? » sur chaque écran ouvre 3 étapes courtes.
   - Une page « Comment ça marche » dans Moi regroupe tout.
   - Sur la page abonnements, un « ? » explique les avantages pas évidents.
6. **Vérifications** :
   - 17 tests sur 17 passent : 7 parcours, 6 droits, 4 jokers.
   - L'audit d'accessibilité ne trouve rien, en sombre comme en clair.
   - Les captures des écrans modifiés ont été prises en 390 px.

## Ce qui n'a pas pu se faire (et pourquoi)

- `PROMPT-ETAPE-SUIVANTE.md` et `PLAN-analyse-parties.md` n'existent pas dans le projet. J'ai suivi le grand prompt que j'avais déjà. Les jokers repèrent donc les pièges du carnet et 4 motifs (mat, gain de dame, de pièce, de matériel), mais pas les détecteurs de ce plan.
- **Salles entre amis** : ni le Fou ni les jokers n'y sont branchés. Il faut que le serveur partage les deux options entre les joueurs (« Fou commentateur », « Partie avec jokers »). C'est la prochaine étape.
- Les examens de ceinture n'existent pas encore. Le Fou a déjà un mode « calme » prêt pour eux.
- 3 répliques que tu voulais garder telles quelles dépassent 15 mots (gaffe n° 2, beau coup n° 2, série n° 1).
- La vidéo d'exemple utilise la voix gratuite (edge-tts) partout, sans aucun crédit ElevenLabs. La voix Hugo des vidéos courtes peut être refaite après ton OK, mais elle coûte des crédits.
- Les ceintures comptent maintenant les cartes **maîtrisées** (3 étoiles), pour qu'elles ne deviennent pas plus faciles avec la nouvelle règle des cartes.

## Relecture Codex

Une seule relecture de tout le code, lancée à 23:22 quand la limite de Codex revient. Le résultat sera ajouté ici.

## Prochaines étapes (après ton OK)

1. Valider la vidéo d'exemple. Ensuite, re-rendu complet dans la release `videos-v2`.
2. Brancher le Fou et les jokers dans les salles, avec l'accord des deux joueurs.
3. Section 6 (Metricool), section 7 (R2), section 8 (Umami).
