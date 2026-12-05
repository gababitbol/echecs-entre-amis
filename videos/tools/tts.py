# Voix off gratuite (edge-tts, voix Microsoft) : python3 tools/tts.py <id-leçon>
# Lit scripts/<id>.json, écrit public/voices/<id>/<segment>.mp3 + <segment>.words.json
# (le moment exact de chaque mot, pour caler les sous-titres)
import asyncio, json, os, sys

VOICE = "fr-FR-RemyMultilingualNeural"
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")

async def one(text, mp3, words_file, voice, rate):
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

async def main(lesson_id):
    script = json.load(open(os.path.join(ROOT, "scripts", f"{lesson_id}.json")))
    out = os.path.join(ROOT, "public/voices", lesson_id)
    os.makedirs(out, exist_ok=True)
    voice = script.get("edgeVoice", VOICE)
    rate = script.get("rate", "+0%")
    for s in script["segments"]:
        await one(s["text"], os.path.join(out, f"{s['id']}.mp3"), os.path.join(out, f"{s['id']}.words.json"), voice, rate)
        print("ok", s["id"])

if __name__ == "__main__":
    asyncio.run(main(sys.argv[1]))
