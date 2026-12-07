# Fabrique public/music/loop-frein.mp3 : la musique de fond en continu, qui s'arrête net comme un disque qu'on freine
# quand l'image se fige (fin de l'accroche de 6 s), reste coupée pendant « On rembobine ! » et le rembobinage,
# puis repart là où elle s'était arrêtée quand le fond passe à la leçon.
# Les instants suivent Accroches.tsx : accroche = 180 images, FIGE = 30, REMBOBINE = 30 (30 i/s).
# Usage : python3 tools/musique-frein.py
import subprocess, numpy as np
SR, DUREE = 44100, 200.0                # 200 s : plus long que n'importe quel short
T0 = 180 / 30                           # l'image se fige (6,0 s)
FREIN = (T0, T0 + 0.25)                 # le disque freine jusqu'à l'arrêt
REPART = ((180 + 30 + 30) / 30, (180 + 30 + 30) / 30 + 0.4)  # la musique repart (fondu d'entrée 0,4 s)
src = subprocess.run(["ffmpeg", "-v", "error", "-i", "public/music/loop.mp3", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
x = np.frombuffer(src, np.float32).reshape(-1, 2)
n = int(DUREE * SR)
t = np.arange(n) / SR
v = np.ones(n); g = np.ones(n)
a, b = FREIN; m = (t >= a) & (t < b); u = (t[m] - a) / (b - a); v[m] = (1 - u) ** 1.5; g[m] = 1 - u ** 2
m = (t >= FREIN[1]) & (t < REPART[0]); v[m] = 0; g[m] = 0
a, b = REPART; m = (t >= a) & (t < b); g[m] = (t[m] - a) / (b - a)
pos = np.concatenate([[0], np.cumsum(v[:-1])])          # position de lecture (en échantillons) dans la boucle
i = pos.astype(np.int64); fr = (pos - i)[:, None]
L = len(x); y = x[i % L] * (1 - fr) + x[(i + 1) % L] * fr
y *= g[:, None]
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", "-b:a", "192k", "public/music/loop-frein.mp3"], input=y.astype(np.float32).tobytes(), check=True)
print("ok public/music/loop-frein.mp3")
