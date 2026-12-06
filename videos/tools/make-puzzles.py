# Image « défi du matin » (1080x1350) pour chaque vidéo courte : la position au moment de « À toi de jouer ».
#   python3 tools/make-puzzles.py [id ...]
import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "out/puzzles")
FUT = "/System/Library/Fonts/Supplemental/Futura.ttc"
GOLD, INK, BG = (240, 180, 76), (20, 22, 27), (17, 19, 24)


def font(size, idx):
    return ImageFont.truetype(FUT, size, index=idx)


def make(id):
    d = json.load(open(os.path.join(ROOT, "src/data", f"{id}-short.json")))
    think = next(p["think"] for p in d["plies"] if p.get("think") is not None)
    at = (think + 60) / d["fps"]
    tmp = os.path.join(OUT, f".{id}.png")
    subprocess.check_call(["ffmpeg", "-v", "error", "-y", "-ss", f"{at:.3f}", "-i",
                           os.path.join(ROOT, "out/shorts", f"{id}-short.mp4"), "-frames:v", "1", tmp])
    fr = Image.open(tmp).convert("RGB")
    os.remove(tmp)
    crop = fr.crop((0, 110, 1080, 1458))  # titre + plateau + bandeau « Toi »
    s = 0.84
    crop = crop.resize((round(1080 * s), round(1348 * s)), Image.LANCZOS)
    # fond : le haut de la vidéo (dégradé sombre) étiré, puis le plateau posé avec des bords fondus
    img = fr.crop((0, 110, 12, 1900)).resize((1080, 1350)).filter(ImageFilter.GaussianBlur(20))
    mask = Image.new("L", crop.size, 0)
    ImageDraw.Draw(mask).rectangle((36, 0, crop.width - 36, crop.height), fill=255)
    img.paste(crop, ((1080 - crop.width) // 2, 28), mask.filter(ImageFilter.GaussianBlur(14)))
    dr = ImageDraw.Draw(img)
    y0 = 28 + crop.height + 22
    dr.rounded_rectangle((90, y0, 990, y0 + 128), 30, fill=GOLD)
    dr.text((540, y0 + 44), "Trouve le coup gagnant", font=font(54, 2), fill=INK, anchor="mm")
    dr.text((540, y0 + 97), "La réponse en vidéo ce soir à 18 h", font=font(34, 0), fill=INK, anchor="mm")
    p = os.path.join(OUT, f"{id}-defi.jpg")
    img.save(p, quality=92)
    print("ok", p)


ids = sys.argv[1:] or sorted(f[:-11] for f in os.listdir(os.path.join(ROOT, "src/data")) if f.endswith("-short.json"))
for i in ids:
    make(i)
