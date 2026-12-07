> **Décision du 7 déc. 2026** : la prise ralentie ci-dessous est abandonnée. `../par-mes-grelots.mp3` est maintenant
> la prise d'origine de la voix 2 (`../brut/2-2.mp3`, 0 à 1,05 s), fluide, comme le veut la marque.

# « Par mes grelots ! » : test de compréhension

Clip retenu : `../par-mes-grelots.mp3` (voix « Fou du Roi » oAwrB974OJ2aV5vrol6O, modèle eleven_multilingual_v2,
texte « Par mes... grelots ! » : une pause après « mes », débit plus lent ; 1,26 s).

Transcription automatique (Whisper medium, français), 5 conditions d'écoute réelles :

| Essai | Condition | Résultat |
|---|---|---|
| 1 | voix seule | ✓ Par mes... Grelots ! |
| 2 | encodé comme la vidéo (AAC 128k) | ✓ Par mes... Grelots ! |
| 3 | avec la musique des vidéos réseaux | ✓ Par mes... Grelots ! |
| 4 | avec la musique des vidéos site | ✓ Par mes... Grelots ! |
| 5 | musique + bruit de coup | ✓ Par mes... Grelots ! |

Bilan : 5/5. Le petit modèle Whisper (small) entend souvent « Parmez grelot » ou « Parmi grelot »
(« par mes » et « parmez » se prononcent pareil) : on garde donc ce clip validé, réutilisé partout.
Essais rejetés : a*.mp3 (eleven_v3), b*.mp3 (sans pause), c1/c2, d*.mp3 (« Par mais... »).
