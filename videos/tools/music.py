# Musique de fond maison (donc libre de droits) : une boucle lo-fi douce de 32 s.
# python3 tools/music.py → public/music/loop.wav
import numpy as np, wave, os

SR = 44100
BPM = 90
beat = 60 / BPM
bars = 12  # 12 mesures de 4 temps = 32 s
n = int(SR * beat * 4 * bars)
t = np.arange(n) / SR
out = np.zeros(n)

def note(freq, start, dur, vol, kind="pad"):
    i0, i1 = int(start * SR), min(n, int((start + dur) * SR))
    if i0 >= n:
        return
    tt = np.arange(i1 - i0) / SR
    if kind == "pad":
        w = np.sin(2 * np.pi * freq * tt) + 0.35 * np.sin(2 * np.pi * freq * 2.003 * tt) + 0.15 * np.sin(2 * np.pi * freq * 0.5 * tt)
        env = np.minimum(1, tt / 0.6) * np.minimum(1, (dur - tt) / 0.8)
    elif kind == "pluck":
        w = np.sin(2 * np.pi * freq * tt) + 0.3 * np.sin(2 * np.pi * freq * 3 * tt)
        env = np.exp(-tt * 5) * np.minimum(1, tt / 0.005)
    out[i0:i1] += vol * w * np.clip(env, 0, 1)

def hz(m):
    return 440 * 2 ** ((m - 69) / 12)

# Am7 – Fmaj7 – C – G (en notes MIDI)
chords = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]]
arp = [0, 2, 1, 3, 2, 1, 3, 2]
for b in range(bars):
    ch = chords[b % 4]
    t0 = b * beat * 4
    for m in ch:
        note(hz(m - 12), t0, beat * 4 + 0.6, 0.05)
    note(hz(ch[0] - 24), t0, beat * 4, 0.09)  # basse
    for k in range(8):
        note(hz(ch[arp[k]] + 12), t0 + k * beat / 2, 0.5, 0.035 if k % 2 else 0.05, "pluck")
    # batterie très douce : grosse caisse sur 1 et 3, charleston sur les croches
    for k in range(4):
        i0 = int((t0 + k * beat) * SR)
        if k % 2 == 0 and i0 < n:
            tt = np.arange(int(0.25 * SR)) / SR
            kick = np.sin(2 * np.pi * (50 + 80 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 12)
            out[i0:i0 + len(kick)] += 0.22 * kick[: n - i0]
    for k in range(8):
        i0 = int((t0 + k * beat / 2) * SR)
        if i0 < n:
            ln = int(0.04 * SR)
            hat = np.random.default_rng(b * 8 + k).standard_normal(ln) * np.exp(-np.arange(ln) / SR * 90)
            out[i0:i0 + ln] += 0.018 * hat[: n - i0]

# fondu aux bords pour que la boucle se raccorde sans clic
f = int(0.05 * SR)
out[:f] *= np.linspace(0, 1, f)
out[-f:] *= np.linspace(1, 0, f)
out = out / np.max(np.abs(out)) * 0.8
pcm = (np.stack([out, out], axis=1) * 32767).astype(np.int16)
path = os.path.join(os.path.dirname(__file__), "..", "public/music/loop.wav")
with wave.open(path, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("ok", round(n / SR, 1), "s")
