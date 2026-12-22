"""Adds two small fresh-water ponds to Volkan Adası (run once, idempotent).
Edits data/v_terrain.bin, data/v_ground.png and data/v_island.json in place."""
import json
import numpy as np
from PIL import Image
from scipy import ndimage as nd

N, U = 750, 4.0
OFF = np.array([-2600.0, 4300.0])
D = "data"
T = np.fromfile(f"{D}/v_terrain.bin", dtype=np.uint8).reshape(N, N)
if (T == 4).any():
    print("ponds already there"); raise SystemExit
info = json.load(open(f"{D}/v_island.json"))
objs = np.array([[o[1], o[2]] for o in info["objects"]])
volc = np.array(info["volcano"])
R = 16  # pond radius in cells (64 world units)
yy, xx = np.mgrid[0:N, 0:N]
grass = (T == 2) | (T == 6)
far_ok = nd.distance_transform_edt(grass) > R + 5          # well inside grass
lava = T == 9
lava_far = nd.distance_transform_edt(~lava) > 60
cand = np.argwhere(far_ok & lava_far)
rng = np.random.default_rng(5)
rng.shuffle(cand)
picked = []
for cy, cx in cand:
    w = OFF + np.array([cx, cy]) * U
    if np.linalg.norm(w - volc) < 650:
        continue
    if np.min(np.linalg.norm(objs - w, axis=1)) < (R * U + 12):
        continue
    if any(np.linalg.norm(w - p) < 1000 for p in picked):
        continue
    picked.append(w)
    if len(picked) == 2:
        break
print("ponds at", picked)
img = np.array(Image.open(f"{D}/v_ground.png").convert("RGB"))
S = img.shape[0]
k = S / (N * U)          # image px per world unit
def col(h):
    h = h.lstrip("#"); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.uint8)
iy, ix = np.mgrid[0:S, 0:S]
water_i = np.zeros((S, S), bool)
for w in picked:
    c = (w - OFF) / U
    T[(xx - c[0]) ** 2 + (yy - c[1]) ** 2 <= R * R] = 4
    ci = (w - OFF) * k
    water_i |= (ix - ci[0]) ** 2 + (iy - ci[1]) ** 2 <= (R * U * k) ** 2
bank = nd.binary_dilation(water_i, iterations=max(1, int(9 * k))) & ~water_i
img[bank] = col("#d8c48b")
edge = nd.binary_dilation(water_i, iterations=max(1, int(3 * k))) & ~water_i
img[edge] = col("#2f5b84")
inner = nd.distance_transform_edt(water_i) / k
img[water_i] = col("#4aa3ea")
img[water_i & (inner > 12) & (inner < 20)] = col("#8fd0fb")
img[water_i & (inner >= 20)] = col("#59b2f0")
Image.fromarray(img).save(f"{D}/v_ground.png", optimize=True)
T.tofile(f"{D}/v_terrain.bin")
# drop flat decorations that now sit in a pond
info["deco"] = [d for d in info["deco"] if all(np.linalg.norm(np.array(d[1:3]) - p) > R * U + 20 for p in picked)]
info["ponds"] = [[round(float(p[0]), 1), round(float(p[1]), 1)] for p in picked]
json.dump(info, open(f"{D}/v_island.json", "w"), separators=(",", ":"))
