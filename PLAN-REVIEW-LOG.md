# Journal de relecture — PLAN-DESIGN-SYSTEM.md

- Hôte / coordinateur : Claude (Claude Code). Relecteur du plan : Codex CLI 0.174.0 (modèle par défaut de sa configuration). Constructeur : Claude. Inspection finale : session Codex neuve.
- Portée : phase 2 de PROMPT-UI-UX.md (système de design). Autorisation : « fais tout » (utilisateur, 06/12/2026).
- Limites : 3 tours de relecture maximum, 2 tours de correction, 2 inspections.
- Tour 1, essai 1 : ÉCHEC technique (pas une approbation) — le modèle par défaut de Codex, gpt-5.3-codex, est refusé avec un compte ChatGPT. Relance avec --model gpt-6-astra (choix explicite).

## Tour 1 — Codex (gpt-6-astra, effort xhigh, lecture seule) — REVISE
Résultat : /private/tmp/claude-501/s/974571102404/scratchpad/claudex/r1b/claudex-jd8_1zws/result.json
8 remarques (DS-001 high ; DS-002 à DS-008 medium) : cascade des sélecteurs en double, variables de l'échiquier, héritage du thème, minuterie de 6 s, tailles de texte, accessibilité existante, scripts d'audit absents du dépôt, serveur des salles absent en vérification.
Dispositions : toutes acceptées (DS-001 en variante : fusion reportée en phase 5). Détail dans feedback1.md, reproduit ci-dessous.
Dispositions du coordinateur (Claude) sur le tour 1 — toutes les remarques sont ACCEPTÉES après vérification dans le code :

- DS-001 (high) ACCEPTÉ, variante : la fusion des sélecteurs en double est RETIRÉE de la phase 2 (§2.3). Ils sont seulement tokenisés sur place, sans aucun déplacement de règle ; fusion en phase 5. Vérifié : .play-card l.740 (mise en page) / l.822 (transition).
- DS-002 ACCEPTÉ : tous les lecteurs migrés vers --sq-* (GameBoard.jsx l.70-119, QuizBoard, styles.css) + alias des anciens noms dans les deux thèmes + contrôle des var() orphelines (critère 9) + captures des états de l'échiquier (§6.6).
- DS-003 ACCEPTÉ : deux portées de thème complètes ; chaque élément porteur de data-theme reçoit color, background-color et color-scheme ; captures des zones sombres sous un document clair (§2.6).
- DS-004 ACCEPTÉ : les durées des minuteries fonctionnelles sont exclues de l'échelle de mouvement ; --dur-autonext 6s partagé avec AUTO_NEXT_MS dans Feed.jsx (§2.2, §3, critère 10).
- DS-005 ACCEPTÉ : noms de tokens corrigés ; tailles classées par rôle (texte lu → --text-body ; étiquettes et aides → --text-small 14 px) ; tout écart > 1 px listé (§3).
- DS-006 ACCEPTÉ : corrections d'accessibilité de l'existant ajoutées (§2.8 : .level, carte Rejoindre, contraste du carnet).
- DS-007 ACCEPTÉ : les outils d'audit sont versionnés dans audit/tools/ avec leur package.json (shots, journeys, diff) ; ils n'existaient que dans un dossier temporaire.
- DS-008 ACCEPTÉ : la vérification sert le nouveau build par le serveur Node (server/ sert client/dist + les salles sur 3001) avec un contrôle /healthz ; build sans VITE_SOCKET_URL.

## Tour 2 — Codex (gpt-6-astra, reprise de session) — REVISE
Résultat : /private/tmp/claude-501/s/974571102404/scratchpad/claudex/r2/claudex-59g7s3k9/result.json
DS-001 à DS-008 jugés traités. 1 nouvelle remarque : DS-009 (medium) — les espacements ne sont pas migrés vers --space-*.
Dispositions du coordinateur (Claude) sur le tour 2 :

- DS-009 ACCEPTÉ. Vérifié : styles.css (padding de page 24px 16px 48px et ~centaines de px d'espacement) et Club.jsx l.34/l.72 (marginTop: 10). Le plan ajoute :
  - §2.2 : migration des margin/padding/gap (CSS et style={{…}} des .jsx) vers --space-* ; valeurs de l'échelle → token exact ; hors échelle → token le plus proche, égalité vers le haut (écart ≤ 4 px) ; rem/em convertis ; exceptions : 0, traits de 1 à 3 px, env(safe-area-inset-*), %, auto ;
  - critère 11 : check-tokens.mjs signale tout espacement en px hors token ;
  - critère 6 et §6.2 mis à jour (différences visuelles attendues listées).
Note : l'implémentation a commencé en parallèle (tokens.css, couleurs, durées, composants) ; l'inspection finale portera sur le diff complet.

## Tour 3 — Codex (gpt-6-astra, reprise) — REVISE
Résultat : /private/tmp/claude-501/s/974571102404/scratchpad/claudex/r3/claudex-b4ee8r6w/result.json
DS-001 à DS-009 traités. 1 nouvelle remarque : DS-010 (medium) — l'arrondi des espacements casse la géométrie de la barre d'onglets (69 px contre 64 réservés) et la borne « ≤ 4 px » était fausse (40 → 48, 110 → 48).
Décision : un 4e tour est lancé (limite de la skill : 5) car les remarques convergent et sont précises.
Dispositions du coordinateur (Claude) sur le tour 3 :

- DS-010 ACCEPTÉ. Vérifié : .tabbar 6px + .tab 52px + bordure = 65 px, .feed réserve --tabbar-h 64px ; arrondir 6→8 aurait donné 69 px. Le plan (§2.2) distingue maintenant :
  - espacement ordinaire ≤ 32 px → token le plus proche (écart ≤ 4 px, borne corrigée) ;
  - > 32 px → valeur exacte par composition de tokens (36, 40, 44 px) ;
  - compensations de mise en page : --tabbar-h dérivée de --tab-h (48 px) + 2 × --tabbar-pad (--space-2) + 1 px = 65 px, lue par .feed, .app-main, .me-space et les toasts ; plus de valeur en dur séparée ;
  - .me-space : calc(var(--tabbar-h) + var(--space-7)) au lieu de 110 px (≈ 113 px, compensation de la barre, pas un arrondi à 48).

## Tour 4 — Codex (gpt-6-astra, reprise) — APPROVED
Résultat : /private/tmp/claude-501/s/974571102404/scratchpad/claudex/r4/claudex-oin7nmhy/result.json
Plan SHA256 31a272d3dd6422ffbc22b0281e88c9357ba0c2f2f36a3da3c3dc2e2539be2aeb. Aucune remarque restante.
Limites signalées par Codex : l'approbation porte sur le plan ; le diff final doit être inspecté à part (session Codex neuve).

## Inspection finale — Codex (session neuve) — ÉCHEC (quota)
Lancée sur e5f1d47 (base 26a185f). Codex s'est arrêté après ~50 s : « usage limit », de nouveau disponible vers 18 h 13.
Ce n'est PAS une approbation : le code de la phase 2 reste non inspecté par Codex. Pas de bascule vers un autre modèle (règle de la skill).
À relancer après 18 h 13 sur l'ensemble des commits de la branche depuis 26a185f.

## Inspection finale — Codex gpt-6-astra (session neuve, base 26a185f) — REVISE
Résultat : /private/tmp/claude-501/s/974571102404/scratchpad/claudex/inspect2/claudex-lew_z_pj/result.json
Statut runner « failed » : le code a changé pendant l'inspection (lecteur, sous-titres, tests ajoutés après) → ces derniers commits ne sont PAS couverts.
13 remarques (2 hautes, 10 moyennes, 1 basse) : REV-001 pas d'ErrorBoundary sur les routes lazy (hors ligne) ; REV-008 murs payants illisibles en thème clair ;
REV-002 VideoControls suit l'ancienne <video> après changement de version ; REV-003 /club?offre= ne se met pas à jour (routeur = chemin seulement) ;
REV-004/005 limite du carnet contournable (Lesson.jsx:503, cartes existantes) ; REV-006 victoire niveau 3 → niveau 4 sans Club ; REV-007 ceinture orange+ attribuée sans Club ;
REV-009 Sheet : touch-action pan-y ; REV-010 rayons/ombres pas tous migrés ; REV-011 animations hors reduced-motion ; REV-012 captures robot/leçon incomplètes ; REV-013 galerie /design incomplète.
Dispositions : en attente de l'accord de l'utilisateur.

### Dispositions du coordinateur (Claude) — toutes acceptées et corrigées (commits 6f7220a et suivant)
- REV-001 : ui/RouteBoundary.jsx autour des pages chargées à la demande → « Tu es hors ligne » + Réessayer. Test : droits.test.mjs « Hors ligne ».
- REV-008 : .paywall sur --surface-1 / --text / --text-2 (contraste vérifié par axe en clair : 0 erreur, écrans mur-fil et lecon-mur).
- REV-004/005 : règle unique peutAcceder("cartesCarnet", { id, ids }) appelée par trapbook.recordAttempt / dueIds / carteOuverte ; cartes au-delà de 3 visibles mais verrouillées. Tests : 2.
- REV-006 : RobotGame refuse une partie enregistrée sur un niveau fermé ; la victoire ne propose le niveau suivant que s'il est ouvert. Test : 1.
- REV-007 : beltProgress plafonné par peutAcceder("ceinturesMax"). Tests : 2 (Gratuit reste jaune, Club passe orange).
- REV-002 : <VideoControls key={src}> → se rattache à la nouvelle vidéo et réapplique son + vitesse.
- REV-003 : le routeur suit aussi location.search.
- REV-009 : poignée (zone agrandie) et fenêtre sans défilement en touch-action: none ; pointercancel ne ferme plus.
- REV-010 : rayons → --radius-xs/sm/md/lg/pill (nouveau --radius-xs 4px) ; ombres d'élévation → --shadow-1/2/3/up. Anneaux, lueurs et insets gardés (ce sont des contours, pas de l'élévation).
- REV-011 : filet global prefers-reduced-motion + GameBoard (animation des pièces 0 ms, pas de pulsation d'échec).
- REV-012 : shots.mjs pose l'état de chaque écran (partie en cours, leçon ouverte, murs), vérifie l'élément attendu et la route, échoue sur erreur ; a révélé 3 problèmes réels, corrigés (pièces sans nom, repères dans le curseur, contraste du bouton vitesse).
- REV-013 : /design complété (tous les jetons de couleur, rayons, ombres, mouvement, matrice d'états des boutons, murs payants).
Preuves : npm test (13 tests) vert deux fois de suite ; audit sombre + clair 0 erreur sur 13 écrans ; /design 0 erreur.

## Inspection n° 2 — Codex — ÉCHEC (quota)
Lancée sur bed4c34 (base 26a185f) : « usage limit », de nouveau possible vers 23 h 18. Pas une approbation ; relance prévue après 23 h 20, sans autre modèle.
