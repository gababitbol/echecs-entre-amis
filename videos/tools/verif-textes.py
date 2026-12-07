# Vérifie qu'AUCUN texte ne sort de l'écran, sur AUCUNE image d'une accroche.
# Rend chaque image avec { texteSeul: true } (seul le texte, sur fond noir), puis regarde les bords.
# Usage (depuis videos/) : python3 tools/verif-textes.py [composition …]   (par défaut : les 5 accroches)
import json, os, subprocess, sys, tempfile
from PIL import Image

COMPS = sys.argv[1:] or ["accroche-1-fin-dabord", "accroche-2-stop", "accroche-3-dame-explose", "accroche-4-chrono", "accroche-5-fou-provoque"]
MARGE = 3  # px (à l'échelle 0,5) : une bande de 6 px réels le long des 4 bords
SEUIL = 60  # luminosité au-dessus de laquelle un pixel compte comme « texte »
ko = 0
for arg in COMPS:
    # « composition:0-179 » pour ne vérifier qu'une plage (ex. l'accroche devant une leçon)
    comp, _, plage = arg.partition(":")
    d = tempfile.mkdtemp(prefix="verif-")
    subprocess.run(["npx", "remotion", "render", "src/index.ts", comp, d, "--sequence", "--image-format=png", "--scale=0.5", *(["--frames=" + plage] if plage else []),
                    "--props", json.dumps({"texteSeul": True}), "--log=error"], check=True)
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
sys.exit(1 if ko else 0)
