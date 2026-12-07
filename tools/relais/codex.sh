#!/bin/zsh
# Lance Codex sur la branche relais-codex : « Lis RELAIS.md et continue ».
# Usage : tools/relais/codex.sh            (refuse si Claude tient un verrou récent)
# Codex passe par le runner claudex (modèle gpt-6-astra), dans un dossier à part : /Users/gabrielabitbol/VS/echecs-relais
set -u
REPO=/Users/gabrielabitbol/VS/echecs
WT=/Users/gabrielabitbol/VS/echecs-relais
RUNNER=/Users/gabrielabitbol/.claude/skills/claudex-loop/scripts/runner.py
LOGS=$HOME/.relais-fou-du-roi
mkdir -p $LOGS
STAMP=$(date +%Y%m%d-%H%M)
VERROU="node $REPO/tools/relais/verrou.mjs"

$VERROU prendre Codex || exit 0

# Le dossier de Codex : branche relais-codex, remise à jour depuis main.
if [ ! -d $WT ]; then
  git -C $REPO worktree add -q -B relais-codex $WT main || { $VERROU liberer Codex Claude; exit 1; }
else
  git -C $WT merge -q --no-edit main || { git -C $WT merge --abort; $VERROU liberer Codex Claude; exit 1; }
fi
# RELAIS.md à jour (celui du dossier principal fait foi) : copié dans le dossier de Codex et commité.
cp $REPO/RELAIS.md $WT/RELAIS.md
git -C $WT add RELAIS.md && git -C $WT commit -q -m "relais : RELAIS.md à jour" 2>/dev/null

cat > $LOGS/consigne-$STAMP.md <<EOF
Lis RELAIS.md et continue.
- Tu es Codex. Tu travailles UNIQUEMENT dans ce dossier, branche relais-codex. Commit à chaque étape finie (message en français), ne pousse pas, ne déploie pas, ne fusionne pas.
- Respecte TOUTES les règles et interdits de RELAIS.md (ne rien acheter, pas d'ElevenLabs, pas de Metricool/Stripe/Cloudflare/compte, ne supprimer aucun fichier, pas de fichiers d'identifiants).
- Commence par relire les 5 derniers commits de main (travail de Claude) et note les problèmes dans « Notes de relecture ».
- Prends la 1re tâche de « Reste à faire » que tu peux faire sans Gabriel. Si toutes demandent Gabriel, écris-le et arrête-toi.
- Avant de t'arrêter (fin ou limite proche) : mets à jour « Tâche en cours », « Reste à faire » et « Journal » dans RELAIS.md, puis commit.
EOF

python3 $RUNNER build --host claude --builder codex --model gpt-6-astra \
  --repo $WT --plan $LOGS/consigne-$STAMP.md --unreviewed-spec \
  --proof "npm --prefix client run build && node client/scripts/check-tokens.mjs" \
  --artifacts $LOGS/run-$STAMP > $LOGS/codex-$STAMP.log 2>&1
CODE=$?

# Fin de Codex (travail fini ou limite atteinte) : on rend la main à Claude.
cp $WT/RELAIS.md $REPO/RELAIS.md 2>/dev/null
$VERROU liberer Codex Claude
osascript -e 'display notification "Codex a fini son tour : Claude reprend (RELAIS.md)." with title "Fou du Roi · relais"' 2>/dev/null
exit $CODE
