#!/bin/zsh
# Toutes les 30 min (LaunchAgent com.fouduroi.relais) : si Claude a été coupé (verrou à Claude
# sans mise à jour depuis plus de 2 h) ou s'il a passé la main (verrou libre, suivant: Codex),
# on lance Codex. Sinon on ne fait rien.
REPO=/Users/gabrielabitbol/VS/echecs
export PATH=/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin
ETAT=$(node $REPO/tools/relais/verrou.mjs etat) || exit 0
if echo "$ETAT" | grep -q '"perime":true' && echo "$ETAT" | grep -q '"tenu":"Claude"'; then
  exec $REPO/tools/relais/codex.sh
fi
if echo "$ETAT" | grep -q '"libre":true' && echo "$ETAT" | grep -q '"suivant":"Codex"'; then
  exec $REPO/tools/relais/codex.sh
fi
