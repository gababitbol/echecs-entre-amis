#!/bin/zsh
# Lance Codex sur la branche relais-codex (partie de la branche de travail du dossier principal) : « Lis RELAIS.md et continue ».
# Usage : tools/relais/codex.sh            (refuse si Claude tient un verrou récent)
# Codex passe par le runner claudex (modèle gpt-6-astra), dans un dossier à part : /Users/gabrielabitbol/VS/echecs-relais
set -u
REPO=/Users/gabrielabitbol/VS/echecs
WT=/Users/gabrielabitbol/VS/echecs-relais
RUNNER=/Users/gabrielabitbol/.claude/skills/claudex-loop/scripts/runner.py
LOGS=$HOME/.relais-fou-du-roi
mkdir -p $LOGS
STAMP=$(date +%Y%m%d-%H%M)
VERROU() { node $REPO/tools/relais/verrou.mjs "$@"; }

VERROU prendre Codex || exit 0

# Le dossier de Codex : branche relais-codex, remise à jour depuis main.
if [ ! -d $WT ]; then
  git -C $REPO worktree add -q -B relais-codex $WT $(git -C $REPO branch --show-current) || { VERROU liberer Codex Claude; exit 1; }
else
  git -C $WT merge -q --no-edit $(git -C $REPO branch --show-current) || { git -C $WT merge --abort; VERROU liberer Codex Claude; exit 1; }
fi
# Fichiers lourds non suivis par git (voix, vidéos rendues, modules) : liens vers ceux du dossier principal.
for d in videos/node_modules client/node_modules server/node_modules videos/public/voices videos/public/voices-hugo videos/voix-hugo-brut videos/out; do
  [ -e $REPO/$d ] && [ ! -e $WT/$d ] && ln -s $REPO/$d $WT/$d
  grep -qx "/$d" $(git -C $WT rev-parse --git-path info/exclude) 2>/dev/null || echo "/$d" >> $(git -C $WT rev-parse --git-path info/exclude)
done
# RELAIS.md et ETAT.md à jour (ceux du dossier principal font foi) : copiés dans le dossier de Codex et commités.
cp $REPO/RELAIS.md $WT/RELAIS.md; cp $REPO/ETAT.md $WT/ETAT.md 2>/dev/null
git -C $WT add RELAIS.md ETAT.md && git -C $WT commit -q -m "relais : RELAIS.md et ETAT.md à jour" 2>/dev/null
AVANT=$(/sbin/md5 -q $REPO/RELAIS.md)

cat > $LOGS/consigne-$STAMP.md <<EOF
Lis RELAIS.md et ETAT.md, puis continue.
- TOUT DE SUITE (avant le reste) : dans ETAT.md, remplace la ligne « 🔨 En cours maintenant » par « 🔨 En cours maintenant : Codex — <la tâche que tu reprends> », pareil dans « Tâche en cours » de RELAIS.md, puis commit « relais : Codex reprend <tâche> ».
- Tu es Codex. Tu travailles UNIQUEMENT dans ce dossier, branche relais-codex. Commit à chaque étape finie (message en français), ne pousse pas, ne déploie pas, ne fusionne pas.
- Respecte TOUTES les règles et interdits de RELAIS.md (ne rien acheter, pas d'ElevenLabs, pas de Metricool/Stripe/Cloudflare/compte, ne supprimer aucun fichier, pas de fichiers d'identifiants).
- Commence par relire les 5 derniers commits de main (travail de Claude) et note les problèmes dans « Notes de relecture ».
- Reprends d'abord la « Tâche en cours » de RELAIS.md là où Claude s'est arrêté, pour la partie que tu peux faire sans Gabriel. Sinon, la 1re tâche de « Reste à faire » faisable sans lui. Si tout demande Gabriel, écris-le et arrête-toi.
- Les voix, vidéos rendues et modules sont des liens vers le dossier principal : tu peux rendre des vidéos (npx remotion render, depuis videos/), mais écris tes rendus dans videos/out/codex/.
- Toutes les 15 min : mets à jour ETAT.md et RELAIS.md (Tâche en cours) et commit.
- Avant de t'arrêter (fin ou limite proche) : mets à jour ETAT.md, puis « Tâche en cours », « Reste à faire » et « Journal » dans RELAIS.md, puis commit.
EOF

/opt/homebrew/bin/python3.12 $RUNNER build --host claude --builder codex --model gpt-6-astra \
  --repo $WT --plan $LOGS/consigne-$STAMP.md --unreviewed-spec \
  --proof "npm --prefix client run build && node client/scripts/check-tokens.mjs" \
  --artifacts $LOGS/run-$STAMP > $LOGS/codex-$STAMP.log 2>&1
CODE=$?

# Fin de Codex (travail fini ou limite atteinte) : on rend la main à Claude.
# On ne recopie RELAIS.md / ETAT.md que si personne ne les a changés entre-temps dans le dossier principal ;
# sinon la version de Codex est gardée à côté (RELAIS-codex.md, ETAT-codex.md) pour que Claude fusionne.
if [ "$(/sbin/md5 -q $REPO/RELAIS.md)" = "$AVANT" ]; then
  cp $WT/RELAIS.md $REPO/RELAIS.md; cp $WT/ETAT.md $REPO/ETAT.md 2>/dev/null
else
  cp $WT/RELAIS.md $REPO/RELAIS-codex.md; cp $WT/ETAT.md $REPO/ETAT-codex.md 2>/dev/null
fi
VERROU liberer Codex Claude
osascript -e 'display notification "Codex a fini son tour : Claude reprend (RELAIS.md)." with title "Fou du Roi · relais"' 2>/dev/null
exit $CODE
