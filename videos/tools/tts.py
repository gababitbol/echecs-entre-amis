# Voix off gratuite (edge-tts, voix Microsoft) : python3 tools/tts.py <id-leçon>
# Lit scripts/<id>.json, écrit public/voices/<id>/<segment>.mp3 + <segment>.words.json
# (le moment exact de chaque mot, pour caler les sous-titres)
import asyncio, json, os, re, subprocess, sys, tempfile

VOICE = "fr-FR-RemyMultilingualNeural"
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")

async def one(text, mp3, words_file, voice, rate, pause=0.0):
    # « pause » > 0 : une phrase = un appel, puis un vrai silence entre les phrases (sinon la voix enchaîne)
    phrases = [p for p in re.split(r"(?<=[.!?…])\s+", text.strip()) if p]
    if pause > 0 and len(phrases) > 1:
        return await phrases_avec_pauses(phrases, mp3, words_file, voice, rate, pause)
    com = __import__("edge_tts").Communicate(text, voice, rate=rate, boundary="WordBoundary")
    words = []
    with open(mp3, "wb") as f:
        async for chunk in com.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                # unités de 100 ns → secondes
                words.append({"text": chunk["text"], "start": chunk["offset"] / 1e7, "end": (chunk["offset"] + chunk["duration"]) / 1e7})
    with open(words_file, "w") as f:
        json.dump(words, f, ensure_ascii=False)

def _duree(f):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).decode())


async def phrases_avec_pauses(phrases, mp3, words_file, voice, rate, pause):
    words, t = [], 0.0
    with tempfile.TemporaryDirectory() as tmp:
        wavs = []
        for i, p in enumerate(phrases):
            m, w = os.path.join(tmp, f"{i}.mp3"), os.path.join(tmp, f"{i}.json")
            await one(p, m, w, voice, rate)
            wav = os.path.join(tmp, f"{i}.wav")
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", m, "-ar", "24000", "-ac", "1", wav], check=True)
            # on coupe le silence de fin de la phrase, puis on ajoute la pause voulue
            ws = json.load(open(w))
            fin = min(_duree(wav), (ws[-1]["end"] + 0.12) if ws else _duree(wav))
            cut = os.path.join(tmp, f"{i}c.wav")
            dur = fin + (pause if i < len(phrases) - 1 else 0.3)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-af", f"atrim=0:{fin},apad", "-t", f"{dur}", cut], check=True)
            for x in ws:
                words.append({"text": x["text"], "start": x["start"] + t, "end": x["end"] + t})
            t += dur
            wavs.append(cut)
        lst = os.path.join(tmp, "l.txt")
        open(lst, "w").write("".join(f"file '{x}'\n" for x in wavs))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c:a", "libmp3lame", "-b:a", "128k", mp3], check=True)
    with open(words_file, "w") as f:
        json.dump(words, f, ensure_ascii=False)


async def main(lesson_id):
    script = json.load(open(os.path.join(ROOT, "scripts", f"{lesson_id}.json")))
    out = os.path.join(ROOT, "public/voices", lesson_id)
    os.makedirs(out, exist_ok=True)
    voice = script.get("edgeVoice", VOICE)
    rate = script.get("rate", "+0%")
    pause = script.get("pause", 0.0)
    for s in script["segments"]:
        await one(s["text"], os.path.join(out, f"{s['id']}.mp3"), os.path.join(out, f"{s['id']}.words.json"), voice, rate, pause)
        print("ok", s["id"])

if __name__ == "__main__":
    asyncio.run(main(sys.argv[1]))
