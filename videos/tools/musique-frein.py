# Fabrique public/music/loop-frein.mp3 : la musique de fond en continu, qui « freine » comme un disque
# pendant le rembobinage de la transition (accroche de 6 s), puis repart normalement.
# Les instants suivent Accroches.tsx : accroche = 180 images, TRANSITION = 36 images (30 i/s).
# Usage : python3 tools/musique-frein.py
import subprocess, numpy as np
SR, DUREE = 44100, 200.0                # 200 s : plus long que n'importe quel short
T0 = 180 / 30                           # début de la transition (6,0 s)
FREIN = (T0 + 2 / 30, T0 + 26 / 30)     # pendant que les pièces glissent : le disque ralentit
REPART = (FREIN[1], T0 + 40 / 30)       # puis il repart jusqu'à la vitesse normale
LENT = 0.18
src = subprocess.run(["ffmpeg", "-v", "error", "-i", "public/music/loop.mp3", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
x = np.frombuffer(src, np.float32).reshape(-1, 2)
n = int(DUREE * SR)
t = np.arange(n) / SR
v = np.ones(n)
a, b = FREIN; m = (t >= a) & (t < b); u = (t[m] - a) / (b - a); v[m] = 1 - (1 - LENT) * (1 - (1 - u) ** 2)
a, b = REPART; m = (t >= a) & (t < b); u = (t[m] - a) / (b - a); v[m] = LENT + (1 - LENT) * u ** 2
pos = np.concatenate([[0], np.cumsum(v[:-1])])          # position de lecture (en échantillons) dans la boucle
i = pos.astype(np.int64); fr = (pos - i)[:, None]
L = len(x); y = x[i % L] * (1 - fr) + x[(i + 1) % L] * fr
y *= (0.55 + 0.45 * v)[:, None]                          # un peu plus bas quand le disque traîne
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", "-b:a", "192k", "public/music/loop-frein.mp3"], input=y.astype(np.float32).tobytes(), check=True)
print("ok public/music/loop-frein.mp3")
