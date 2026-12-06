"""Même extrait de ~15 s avec chaque voix française gratuite d'edge-tts.
Une phrase = un appel TTS, puis un vrai silence entre les phrases (les voix enchaînent trop vite sinon).
Sortie : videos/voix-extraits/<voix>.mp3 (à écouter), + LISEZMOI.md.
Usage : python3 tools/voix_extraits.py
"""
import asyncio, os, subprocess, tempfile
import edge_tts

PHRASES = [
    "Les blancs t'offrent leur dame.",
    "Si tu la prends… tu es mat en deux coups.",
    "Regarde bien.",
    "C'est le mat de Légal, un des plus vieux pièges des échecs.",
    "Le cavalier saute, le fou arrive, et le roi noir n'a plus aucune case.",
]
SILENCE = 0.55  # secondes entre deux phrases

VOIX = [
    # « Multilingual » d'abord (les plus naturelles en général)
    "fr-FR-RemyMultilingualNeural", "fr-FR-VivienneMultilingualNeural",
    "en-US-AndrewMultilingualNeural", "en-US-BrianMultilingualNeural",
    "en-US-AvaMultilingualNeural", "en-US-EmmaMultilingualNeural",
    "en-AU-WilliamMultilingualNeural",
    # voix françaises classiques
    "fr-FR-HenriNeural", "fr-FR-DeniseNeural", "fr-FR-EloiseNeural",
    "fr-FR-YvesNeural", "fr-FR-YvetteNeural",
    "fr-BE-GerardNeural", "fr-BE-CharlineNeural",
    "fr-CH-FabriceNeural", "fr-CH-ArianeNeural",
    "fr-CA-ThierryNeural", "fr-CA-AntoineNeural", "fr-CA-JeanNeural", "fr-CA-SylvieNeural",
]

OUT = os.path.join(os.path.dirname(__file__), "..", "voix-extraits")


async def une_voix(voix, tmp):
    morceaux = []
    for i, p in enumerate(PHRASES):
        f = os.path.join(tmp, f"{voix}-{i}.mp3")
        await edge_tts.Communicate(p, voix, rate="+0%").save(f)
        morceaux.append(f)
    sil = os.path.join(tmp, "sil.mp3")
    if not os.path.exists(sil):
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono",
                        "-t", str(SILENCE), "-c:a", "libmp3lame", "-b:a", "48k", sil], check=True)
    liste = os.path.join(tmp, f"{voix}.txt")
    with open(liste, "w") as fh:
        for j, m in enumerate(morceaux):
            fh.write(f"file '{m}'\n")
            if j < len(morceaux) - 1:
                fh.write(f"file '{sil}'\n")
    dest = os.path.join(OUT, f"{voix.replace('Neural', '')}.mp3")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", liste,
                    "-ar", "44100", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "128k", dest], check=True)
    return dest


async def main():
    os.makedirs(OUT, exist_ok=True)
    ok, ko = [], []
    with tempfile.TemporaryDirectory() as tmp:
        for v in VOIX:
            try:
                ok.append(os.path.basename(await une_voix(v, tmp)))
            except Exception as e:  # voix absente du service ce soir
                ko.append(f"{v} ({type(e).__name__})")
    print("OK", len(ok), ok)
    print("KO", ko)


asyncio.run(main())
