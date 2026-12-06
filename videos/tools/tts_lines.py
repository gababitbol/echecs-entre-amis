# Génère des phrases isolées : python3 tools/tts_lines.py lignes.json
# lignes.json = { "voices/_common/think": "texte", ... } (chemins relatifs à public/, sans .mp3)
import asyncio, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tts import one, VOICE

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")

# options : VOIX=fr-FR-… VITESSE=+0% PAUSE=0.45 python3 tools/tts_lines.py lignes.json
async def main(path):
    lines = json.load(open(path))
    voice, rate, pause = os.environ.get("VOIX", VOICE), os.environ.get("VITESSE", "+10%"), float(os.environ.get("PAUSE", "0"))
    for rel, text in lines.items():
        base = os.path.join(ROOT, "public", rel)
        os.makedirs(os.path.dirname(base), exist_ok=True)
        # déjà fait avec le même texte : on garde
        if os.path.exists(base + ".mp3") and os.path.exists(base + ".txt") and open(base + ".txt").read() == text:
            continue
        await one(text, base + ".mp3", base + ".words.json", voice, rate, pause)
        open(base + ".txt", "w").write(text)
        print("ok", rel)

asyncio.run(main(sys.argv[1]))
