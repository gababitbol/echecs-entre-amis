# Fou du Roi : plan pour gagner de l'argent

## 1. L'abonnement « Club Fou du Roi »

**Gratuit (sans compte)**
- 1 leçon par jour : la leçon du jour, la même pour tout le monde.
- Le défi du jour.
- Jouer avec un ami (salle à 4 chiffres).

**Club : 4,99 € par mois ou 39 € par an (environ 3,25 € par mois), avec 7 jours d'essai gratuit**
- Toutes les leçons, quand tu veux, dans l'ordre que tu veux.
- Les parcours complets (Débutant, Pièges, Tactique, Finales, Parties de légende).
- Le « carnet de pièges » avec la révision automatique (voir partie 3).
- Les nouvelles leçons chaque semaine, en avant-première.
- Pas de pub, jamais (ni pour les gratuits ni pour le Club).

Pourquoi ce prix : sous 5 €, c'est un achat « sans réfléchir ». Chess.com Diamond coûte environ 14 € par mois. On est 3 fois moins cher, en français, et pensé pour 1 minute par jour.

## 2. Le paiement (le vrai système)

**Recommandé : Lemon Squeezy (ou Paddle).** C'est un « vendeur officiel » : il encaisse, il gère la TVA européenne et les factures, et te reverse l'argent. Frais : 5 % + 0,50 € par paiement.

**L'autre option : Stripe.** Frais plus bas (environ 1,5 % + 0,25 €), mais c'est à toi de déclarer la TVA européenne.

Le fonctionnement sur le site :
1. Le visiteur clique sur « Rejoindre le Club » et arrive sur la page de paiement sécurisée (Lemon Squeezy ou Stripe). Le site ne voit jamais la carte.
2. Le paiement envoie un message automatique (« webhook ») au serveur, qui note : cet e-mail est membre.
3. Le membre se connecte avec un **lien magique** reçu par e-mail. Pas de mot de passe.
4. Il peut annuler en 1 clic depuis « Mon abonnement ». Le portail est fourni par le service de paiement.

Ce qu'il faut de ton côté (je ne peux pas le faire à ta place) :
- Un statut pour encaisser, par exemple micro-entrepreneur. Demande à un adulte de confiance ou à un comptable, surtout si tu es mineur.
- Créer le compte Lemon Squeezy ou Stripe à ton nom, et y mettre ton compte bancaire.

Ensuite, je code tout le reste : la page Club, le mur « leçon réservée au Club », le webhook, la connexion par e-mail et « Mon abonnement ».

## 3. Ce qui rend le site unique (pas un Chess.com de plus)

1. **La vidéo qui s'arrête et te fait jouer.** Au moment « À toi de jouer », la vidéo se fige et l'échiquier s'ouvre dessous. Tu dois trouver le coup pour voir la suite. Personne ne fait ça : sur YouTube, tu regardes ; ici, tu joues.
2. **Le carnet de pièges, à collectionner.** Chaque piège appris devient une carte : nom, dessin du piège, rareté (commun, rare, légendaire). Une carte n'est « gagnée » qu'après avoir réussi le piège 3 fois, à quelques jours d'écart. Le site te les redonne au bon moment : c'est la révision espacée. Objectif : compléter le carnet.
3. **« Piège ton pote ».** Depuis une leçon, un bouton crée une salle qui démarre juste avant le piège. Tu envoies le code à un ami. Si tu réussis le piège, il tombe dedans. C'est fun, et ça fait connaître le site.
4. **Le Fou, ton coach avec un caractère.** Le bouffon de la marque commente tes coups avec de l'humour (« Aïe. Même mon chapeau a vu venir la fourchette. »). Toujours le même personnage dans les vidéos, sur le site et sur les réseaux.
5. **1 minute, pas plus.** Chaque leçon tient en une minute, avec une série de jours (flamme) comme Duolingo. Le site est fait pour le métro, pas pour 2 heures d'étude.

## 4. Beaucoup plus de vidéos

Le système qui fabrique les vidéos existe déjà : leçon → vidéo du site + version ralentie + vidéo courte TikTok/Insta. Pour passer de 42 à plus de 300 leçons :

- **Défis tactiques à partir de la base Lichess.** Elle compte plus de 4 millions de puzzles, libres de droits (domaine public, CC0). Ils sont classés par thème : fourchette, clouage, mat en 2… Je choisis les meilleurs, j'écris la leçon, le système fait la vidéo.
- **Parties de légende** : les grandes parties anciennes sont libres de droits (Morphy, Capablanca…). Format : « les 5 coups qui ont tout changé ».
- **Parcours** : Débutant (règles, mats de base), Pièges d'ouverture, Tactique, Finales, Légendes. Chaque parcours compte 30 à 60 leçons.
- **Rythme** : environ 10 nouvelles leçons par semaine. Chaque leçon donne aussi un post TikTok et Insta, ce qui fait tourner les réseaux sans effort.
- **Voix** : voix gratuite sur le site, voix Hugo (ElevenLabs) seulement pour les vidéos courtes des réseaux. Hugo coûte environ 175 crédits par vidéo.

## 5. Ordre proposé

1. Site en ligne (Vercel), lien dans la bio. ← maintenant
2. La vidéo qui s'arrête et te fait jouer + le carnet de pièges : c'est le cœur qui rend unique.
3. 60 nouvelles leçons (tactique Lichess + débutant), pour que le Club ait de la valeur.
4. Paiement + Club, dès que ton compte de paiement est prêt.
5. « Piège ton pote ».
