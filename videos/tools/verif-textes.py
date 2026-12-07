# Vérifie, sur CHAQUE image d'une accroche :
#  1. qu'aucun texte ne sort de l'écran (rendu { texteSeul: true } : seul le texte, sur fond noir ; on regarde les bords) ;
#  2. qu'aucun texte ne passe sur l'échiquier (sauf les gros tampons voulus : STOP !, COUP INTERDIT, TEMPS ÉCOULÉ…) :
#     rendu { plateauSeul: true } (plateaux en blanc, bandes opaques en noir) comparé au texte sans les tampons.
# Usage (depuis videos/) : python3 tools/verif-textes.py [composition …]   (par défaut : les 5 accroches)
import json, os, subprocess, sys, tempfile
from PIL import Image

COMPS = sys.argv[1:] or ["accroche-1-fin-dabord", "accroche-2-stop", "accroche-4-chrono", "accroche-5-fou-provoque", "accroche-6-coup-interdit",
                          "accroche-7-devine", "accroche-8-fou-contre-toi", "accroche-10-piege-1-image"]
SUR_PLATEAU = 40  # px de texte (à l'échelle 0,5) tolérés sur le plateau (anticrénelage)
def rendu(comp, plage, props):
    d = tempfile.mkdtemp(prefix="verif-")
    subprocess.run(["npx", "remotion", "render", "src/index.ts", comp, d, "--sequence", "--image-format=png", "--scale=0.5", *(["--frames=" + plage] if plage else []),
                    "--props", json.dumps(props), "--log=error"], check=True)
    return d
MARGE = 3  # px (à l'échelle 0,5) : une bande de 6 px réels le long des 4 bords
SEUIL = 60  # luminosité au-dessus de laquelle un pixel compte comme « texte »
ko = 0
for arg in COMPS:
    # « composition:0-179 » pour ne vérifier qu'une plage (ex. l'accroche devant une leçon)
    comp, _, plage = arg.partition(":")
    d = rendu(comp, plage, {"texteSeul": True})
    mauvaises = []
    for f in sorted(os.listdir(d)):
        im = Image.open(os.path.join(d, f)).convert("L")
        w, h = im.size
        px = im.load()
        bord = [(x, y) for x in range(w) for y in list(range(MARGE)) + list(range(h - MARGE, h))] + \
               [(x, y) for y in range(h) for x in list(range(MARGE)) + list(range(w - MARGE, w))]
        if any(px[p] > SEUIL for p in bord):
            mauvaises.append(int(''.join(c for c in f if c.isdigit()) or 0))
    print(f"{comp} : {'OK' if not mauvaises else 'TEXTE HORS ÉCRAN aux images ' + str(mauvaises[:20])}")
    ko += bool(mauvaises)
    # 2. texte sur l'échiquier
    dp, dt = rendu(comp, plage, {"plateauSeul": True}), rendu(comp, plage, {"texteSeul": True, "sansTampons": True})
    sur = []
    for f in sorted(os.listdir(dp)):
        pl, tx = Image.open(os.path.join(dp, f)).convert("L"), Image.open(os.path.join(dt, f)).convert("L")
        n = sum(1 for a, b in zip(pl.getdata(), tx.getdata()) if a > 200 and b > SEUIL)
        if n > SUR_PLATEAU:
            sur.append(int(''.join(c for c in f if c.isdigit()) or 0))
    print(f"{comp} : {'aucun texte sur l’échiquier' if not sur else 'TEXTE SUR L’ÉCHIQUIER aux images ' + str(sur[:20])}")
    ko += bool(sur)
sys.exit(1 if ko else 0)
