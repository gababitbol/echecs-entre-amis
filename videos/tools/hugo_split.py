# Découpe un long mp3 ElevenLabs (plusieurs phrases séparées par des pauses) en phrases isolées,
# avec le minutage de chaque mot (Whisper + alignement sur le texte connu).
#   python3 tools/hugo_split.py <chunk.mp3> <chunk.json>
# chunk.json = [[ "voices/<id>/<seg>", "texte" ], ...] dans l'ordre où elles ont été lues.
# Sortie : public/voices-hugo/<id>/<seg>.mp3 + .words.json + .txt
import json, os, re, subprocess, sys, unicodedata, difflib

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9]", "", s)


def tokens(text):
    return [w for w in text.split() if norm(w)]


def main(mp3, spec):
    lines = json.load(open(spec))
    import whisper
    model = whisper.load_model(os.environ.get("WHISPER_MODEL", "small"))
    initial = " ".join(t for _, t in lines)[:800]
    r = model.transcribe(mp3, language="fr", word_timestamps=True, initial_prompt=initial)
    hw = [w for s in r["segments"] for w in s["words"]]
    # flux de caractères entendus, chacun relié à son mot Whisper
    heard, owner = [], []
    for k, w in enumerate(hw):
        for c in norm(w["word"]):
            heard.append(c)
            owner.append(k)
    # flux de caractères écrits, chacun relié à (phrase, mot)
    wrote, where = [], []
    toks = [tokens(t) for _, t in lines]
    for li, tk in enumerate(toks):
        for wi, w in enumerate(tk):
            for c in norm(w):
                wrote.append(c)
                where.append((li, wi))
    sm = difflib.SequenceMatcher(None, wrote, heard, autojunk=False)
    m = {}
    for a, b, n in sm.get_matching_blocks():
        for x in range(n):
            m[a + x] = owner[b + x]
    # temps de chaque mot écrit = mots Whisper qui lui correspondent
    times = {}
    for i, key in enumerate(where):
        if i in m:
            w = hw[m[i]]
            s, e = times.get(key, (w["start"], w["end"]))
            times[key] = (min(s, w["start"]), max(e, w["end"]))
    total = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3]))
    spans = []
    for li, tk in enumerate(toks):
        got = [times[(li, wi)] for wi in range(len(tk)) if (li, wi) in times]
        if not got:
            raise SystemExit(f"phrase introuvable : {lines[li][0]}")
        spans.append((got[0][0], got[-1][1]))
    for li, (rel, text) in enumerate(lines):
        s, e = spans[li]
        prev_e = spans[li - 1][1] if li else 0
        next_s = spans[li + 1][0] if li + 1 < len(spans) else total
        a = max(prev_e + 0.05, s - 0.12, 0)
        b = min(next_s - 0.05, e + 0.35, total)
        base = os.path.join(ROOT, "public", rel.replace("voices/", "voices-hugo/", 1))
        os.makedirs(os.path.dirname(base), exist_ok=True)
        subprocess.check_call(["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-to", f"{b:.3f}", "-i", mp3,
                               "-af", "afade=t=out:st={:.3f}:d=0.04".format(max(0, b - a - 0.04)),
                               "-c:a", "libmp3lame", "-b:a", "160k", base + ".mp3"])
        words, last = [], (s, s)
        for wi, w in enumerate(toks[li]):
            st, en = times.get((li, wi), (last[1], last[1]))
            words.append({"text": w, "start": round(st - a, 3), "end": round(en - a, 3)})
            last = (st, en)
        json.dump(words, open(base + ".words.json", "w"), ensure_ascii=False)
        open(base + ".txt", "w").write(text)
        miss = sum(1 for wi in range(len(toks[li])) if (li, wi) not in times)
        print(f"ok {rel} {b - a:.2f}s" + (f"  ({miss} mots devinés)" if miss else ""))


main(sys.argv[1], sys.argv[2])
