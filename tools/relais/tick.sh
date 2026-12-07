#!/bin/zsh
# Toutes les 10 min (LaunchAgent com.fouduroi.relais, tourne même appli Claude fermée) : si Claude a été coupé (verrou à Claude
# sans mise à jour depuis plus de 20 min) ou s'il a passé la main (verrou libre, suivant: Codex),
# on lance Codex. Sinon on ne fait rien.
REPO=/Users/gabrielabitbol/VS/echecs
export PATH=/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin
ETAT=$(node $REPO/tools/relais/verrou.mjs etat) || exit 0
echo "$(date '+%F %T') $ETAT"
# Codex déjà lancé ? on ne double pas
pgrep -f "runner.py build --host claude --builder codex" >/dev/null && exit 0
if echo "$ETAT" | grep -q '"perime":true' && echo "$ETAT" | grep -q '"tenu":"Claude"'; then
  exec $REPO/tools/relais/codex.sh
fi
if echo "$ETAT" | grep -q '"libre":true' && echo "$ETAT" | grep -q '"suivant":"Codex"'; then
  exec $REPO/tools/relais/codex.sh
fi
