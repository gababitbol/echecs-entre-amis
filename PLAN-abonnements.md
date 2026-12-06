# Fou du Roi — Les abonnements

> Ce fichier dit quelle offre débloque quoi. Le paiement Stripe sera branché plus tard :
> pour l'instant, tout fonctionne avec un **interrupteur de test** (Gratuit / Élève / Club / Maître).
> Construis dans l'ordre de la section 8 et fais-moi tester chaque étape.

## 1. Les 4 niveaux

| | Gratuit | Élève | Club ⭐ | Maître |
|---|---|---|---|---|
| **Prix mensuel** | 0 € | **3,99 €** | **5 €** | **9,99 €** |
| **Prix annuel** | — | **39 €** | **49 €** | **99 €** |
| Vidéos en swipe | 2 par jour (remise à zéro chaque jour) | illimitées | illimitées | illimitées |
| Leçons | la leçon du jour | toutes | toutes | toutes |
| Carnet de pièges | 3 cartes | complet | complet | complet |
| Jouer avec un ami (salle) | ✅ | ✅ | ✅ | ✅ |
| Bots du Fou | 3 niveaux faciles | 3 niveaux faciles | tous | tous |
| Ceintures | blanche + jaune | blanche + jaune | **toutes, avec examens et diplômes** | toutes |
| Défi de la semaine + classement | voir seulement | voir seulement | ✅ | ✅ |
| Analyse de tes parties chess.com / Lichess | 10 parties, erreur n°1 seulement | pareil que Gratuit | pareil que Gratuit | **50 parties, tout le rapport, réanalyse toutes les 2 semaines** |
| Le Fou t'explique tes coups (IA) | ❌ | ❌ | ❌ | ✅ **30 explications par jour** |
| Prépare ton adversaire | ❌ | ❌ | ❌ | ✅ |
| **Ta partie en vidéo** (voir section 1 ter) | ❌ | ❌ | ❌ | ✅ **4 vidéos par mois** |
| **Seconde chance** (voir section 1 quater) | ❌ | ❌ | ❌ | ✅ illimité |
| Pub | jamais | jamais | jamais | jamais |

**Essai gratuit** : 7 jours d'essai sur le **Club** (pas sur Maître, à cause du coût de l'IA).

## 1 bis. L'offre Famille

- **99 € par an** (pas de mensuel, pour rester simple et encaisser l'année d'un coup).
- **Jusqu'à 4 profils enfants**, chacun avec tout le contenu **Club** (vidéos, leçons, carnet, toutes les ceintures, tous les bots).
- **1 compte parent** avec :
  - le **tableau de bord** : ceinture et barrettes de chaque enfant, temps passé cette semaine, dernier examen (réussi / raté), série de jours ;
  - un **e-mail chaque dimanche** : « Cette semaine, Noam a gagné une barrette et joué 45 minutes » ;
  - un **réglage de temps maximum par jour** pour chaque enfant (ex. 30 min), avec un message gentil du Fou quand c'est fini ;
  - les **diplômes** de chaque enfant, téléchargeables.
- Chaque enfant a son propre profil (avatar, pseudo, progression), et on passe d'un profil à l'autre comme sur Netflix.
- Option : passer un enfant en Maître pour +4 € par mois (plus tard, si les parents le demandent).
- Sur la page Tarifs : une bande séparée sous les 3 cartes, « Pour toute la famille : 99 €/an pour 4 enfants », avec un bouton.

## 1 ter. « Ta partie en vidéo » (exclusif Maître)

Le Fou transforme **une partie du joueur** en vidéo courte commentée, au format TikTok / Reels / Shorts.

- Le joueur choisit une partie (jouée sur Fou du Roi, ou importée de chess.com / Lichess) → bouton « Fais-en une vidéo ».
- Le système qui fabrique déjà les vidéos des leçons est réutilisé :
  - les 3 à 5 moments forts de la partie sont choisis automatiquement grâce à l'analyse Stockfish (le plus gros changement d'évaluation, le sacrifice, le mat…) ;
  - le Fou commente chaque moment avec humour (« Et là… il ose le sacrifice. Mon chapeau en tremble encore. ») ;
  - durée 30 à 45 secondes, vertical 9:16, musique libre de droits.
- À la fin de la vidéo : le logo **Fou du Roi** + « Crée ta vidéo sur [adresse du site] ». Chaque vidéo partagée est une pub gratuite pour le site.
- Le joueur peut télécharger la vidéo et la partager directement sur WhatsApp, TikTok et Instagram.
- Limite : **4 vidéos par mois** pour Maître. Pack de 5 vidéos en plus à **2,99 €** (achat unique) pour ceux qui en veulent davantage.
- Coût : enregistrer le coût réel de chaque vidéo (calcul + voix) pour vérifier que la limite de 4 par mois reste rentable. Voix gratuite par défaut ; voix premium seulement si le coût le permet.

## 1 quater. « Seconde chance » (exclusif Maître)

- Sur une partie perdue (jouée sur le site ou importée), bouton **« Seconde chance »**.
- Le plateau revient à la position **juste avant la plus grosse gaffe** du joueur (la plus grosse perte en centipions).
- Le joueur rejoue à partir de là contre Stockfish, réglé au niveau de l'adversaire de l'époque.
- S'il refait la même erreur : le Fou l'arrête et montre le bon coup. S'il gagne : « Revanche réussie ! » + la partie s'ajoute à son carnet.
- Les autres gaffes de la même partie sont proposées ensuite (« Il t'en reste 2 à corriger »).
- Coût : nul (Stockfish tourne dans le navigateur).

## 2. Ce qu'il reste par paiement mensuel (pour info)

Estimation avec TVA française 20 % + frais Stripe (carte européenne 1,5 % + 0,25 €, Billing 0,7 %, Tax 0,5 %) :
Élève ≈ 2,97 € · Club ≈ 3,78 € · Maître ≈ 7,81 € (avant le coût de l'IA).

## 3. La page « Tarifs »

- Un interrupteur **Mensuel / Annuel** en haut. En annuel, afficher l'économie (« 2 mois offerts »).
- 3 cartes côte à côte (l'une sous l'autre sur téléphone) : **Élève, Club, Maître**.
  - Le **Club** est au milieu, plus grand, avec un badge « ⭐ Le plus choisi » et le bouton « Essayer 7 jours gratuits ».
  - Chaque carte : prix en gros, 4 à 5 avantages maximum en phrases courtes, un bouton.
- Sous les cartes : « Annulable en 1 clic, à tout moment. » + 3 questions fréquentes (Comment annuler ? Ça marche sur téléphone ? C'est quoi une ceinture ?).
- Le Fou en bas de page avec une phrase drôle.

## 4. Les murs payants (où on propose l'abonnement)

Chaque mur montre **ce qu'on rate** et propose **l'offre la moins chère qui le débloque** :

| Moment | Ce qui s'affiche | Offre proposée |
|---|---|---|
| Swipe vers la 3e vidéo du jour | vidéo floutée + « Tu veux la suite ? » + « Revenir demain gratuitement » | Élève |
| Clic sur la ceinture orange | programme visible, cadenas sur l'examen | Club (avec essai 7 jours) |
| Bot niveau 4 et plus | visage du Fou + cadenas | Club |
| Rapport d'analyse, erreurs 2 et 3 | nombre visible (« 9 fois en 10 parties »), détail flouté | Maître |
| Bouton « Explique-moi ce coup » | aperçu d'une explication floutée | Maître |

Un mur ne bloque jamais la navigation : il y a toujours un bouton pour fermer et continuer en gratuit.

## 5. Les règles techniques

- Une seule fonction centrale `peutAcceder(utilisateur, fonctionnalite)` qui lit le tableau de la section 1. **Aucune** vérification d'offre éparpillée ailleurs dans le code.
- Le tableau des droits vit dans un seul fichier de configuration (`abonnements.config.ts`) pour pouvoir changer un prix ou un avantage sans toucher au reste.
- Les vérifications importantes (analyse 50 parties, explications IA, examens de ceinture) se font **côté serveur**, pas seulement dans le navigateur.
- Compteur d'explications IA : 30 par jour pour Maître, remis à zéro à minuit (heure de Paris). Enregistrer le coût réel de chaque appel IA pour qu'on puisse calculer le coût moyen par utilisateur.
- Compteur de vidéos gratuites : 2 par jour, remis à zéro à minuit.

## 6. Changer d'offre

- Monter (ex. Élève → Club) : immédiat, on paie seulement la différence au prorata.
- Descendre (ex. Maître → Club) : à la fin de la période déjà payée.
- Annuler : accès gardé jusqu'à la fin de la période payée, puis retour en Gratuit. La progression (ceintures, carnet) est **gardée**, seulement verrouillée.

## 7. Quand on branchera Stripe (plus tard, pas maintenant)

- 7 prix à créer : Élève, Club et Maître, chacun en mensuel et en annuel, plus Famille en annuel. Plus un produit à achat unique : le pack de 5 vidéos à 2,99 €.
- Stripe Checkout pour payer, le portail client Stripe pour gérer et annuler, un webhook pour mettre à jour l'offre de l'utilisateur.
- Stripe Tax activé.
- Clés Stripe uniquement dans les variables d'environnement de Vercel, jamais dans le code.

## 8. Ordre de construction

1. `abonnements.config.ts` + la fonction `peutAcceder` + l'interrupteur de test.
2. La page Tarifs.
3. Les murs payants du tableau de la section 4, un par un.
4. Les compteurs (vidéos gratuites, explications IA).
5. L'offre Famille : profils enfants, tableau de bord parent, temps maximum par jour.
6. « Ta partie en vidéo » (après la fonctionnalité d'analyse des parties, car elle s'en sert).
7. Plus tard : Stripe.

## 9. C'est réussi quand…

- En passant l'interrupteur de Gratuit à Maître, chaque fonctionnalité se débloque exactement comme dans le tableau de la section 1.
- Changer un prix ou un avantage = modifier une seule ligne dans `abonnements.config.ts`.
- Un utilisateur Gratuit ne peut pas obtenir l'analyse complète ou une explication IA, même en bidouillant le navigateur.
