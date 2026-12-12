"""Volkan Adası: a second, smaller island south-west of the main one.
Outputs data/v_ground.png, data/v_terrain.bin, data/v_island.json, data/v_snowmask.png."""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

OUT = sys.argv[1] if len(sys.argv) > 1 else "data"
rng = np.random.default_rng(777)
N = 750            # logic grid cells
U = 4.0            # world units per cell -> 3000 world units
SIZE = N * U
OFF = (-2600.0, 4300.0)   # top-left of this region in world coordinates
SS = 3072          # supersampled render
RES = 1280         # final ground texture
k = SS / SIZE

def fbm(n, scales, weights):
    out = np.zeros((n, n), np.float32)
    for s, w in zip(scales, weights):
        a = nd.gaussian_filter(rng.standard_normal((n, n)).astype(np.float32), s, mode="wrap")
        out += w * a / (a.std() + 1e-6)
    return out

yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
cx, cy = N / 2, N / 2
r = np.sqrt(((xx - cx) / (N * 0.36)) ** 2 + ((yy - cy) / (N * 0.33)) ** 2)
noise = fbm(N, [45, 18, 7], [1.0, 0.45, 0.15])
land = (1.0 - r + 0.14 * noise) > 0
lab, nl = nd.label(land)
land = lab == (1 + int(np.argmax(nd.sum(land, lab, range(1, nl + 1)))))
land = nd.binary_fill_holes(land)
dist_coast = nd.distance_transform_edt(land)
sand = land & (dist_coast < 8 + 3 * (noise > 0.3))

# volcano in the middle (slightly north), cone footprint + ash field around it
vx, vy = cx + 10, cy - 25
VR = 95.0                                  # cone base radius in cells (~380 units)
dv = np.hypot(xx - vx, (yy - vy) * 1.6)
ash = land & ~sand & (dv + 25 * fbm(N, [12], [1.0]) < VR * 2.2)
cone = dv < VR

# lava flows: from the crater down to the sea in two directions
def flow(angle):
    pts = []
    p = np.array([vx, vy - 20], np.float32)
    a = angle
    for _ in range(400):
        pts.append(p.copy())
        a += rng.normal(0, 0.12)
        a = 0.85 * a + 0.15 * angle
        p = p + 5 * np.array([math.cos(a), math.sin(a)], np.float32)
        if not land[int(np.clip(p[1], 0, N - 1)), int(np.clip(p[0], 0, N - 1))]:
            for _ in range(5):
                p = p + 5 * np.array([math.cos(a), math.sin(a)], np.float32)
                pts.append(p.copy())
            break
    return nd.gaussian_filter1d(np.array(pts), 2.0, axis=0)

flows = [flow(math.radians(65)), flow(math.radians(150))]

up = lambda a: nd.zoom(a.astype(np.float32), SS / N, order=1)
land_s = up(nd.gaussian_filter(land.astype(np.float32), 1.5)) > 0.5
sand_s = (up(nd.gaussian_filter(sand.astype(np.float32), 1.5)) > 0.5) & land_s
ash_s = (up(nd.gaussian_filter(ash.astype(np.float32), 2.5)) > 0.5) & land_s & ~sand_s

def line_mask(lines, width):
    im = Image.new("L", (SS, SS), 0)
    d = ImageDraw.Draw(im)
    for ln in lines:
        pts = [(float(x) * U * k, float(y) * U * k) for x, y in ln]
        d.line(pts, fill=255, width=int(width * k), joint="curve")
        for (x, y) in pts[::3]:
            w = width * k / 2
            d.ellipse([x - w, y - w, x + w, y + w], fill=255)
    return np.array(im) > 127

lava_s = line_mask(flows, 46.0) & land_s
patch = up(fbm(N, [10], [1.0]))

def col(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)

img = np.zeros((SS, SS, 3), np.float32)
sd = nd.distance_transform_edt(~land_s) / k
t = np.clip(sd / 220.0, 0, 1)[..., None]
img[:] = col("#62bdf2") * (1 - t) + col("#3f9ee6") * t
img[(~land_s) & (sd < 7)] = col("#d9f2ff")
img[land_s] = col("#6fae46")
img[land_s & (patch > 0.6)] = col("#67a541")
img[land_s & (patch < -0.9)] = col("#78b94d")
img[ash_s] = col("#8a8580")
img[ash_s & (patch > 0.4)] = col("#7d7873")
img[sand_s] = col("#5b5a60")                  # black volcanic sand
wet = sand_s & (nd.distance_transform_edt(land_s) / k < 14)
img[wet] = col("#4a4950")
ledge = nd.binary_dilation(lava_s, iterations=int(4 * k)) & ~lava_s & land_s
img[ledge] = col("#3a2a26")
inner = nd.distance_transform_edt(lava_s) / k
img[lava_s] = col("#f2561d")
img[lava_s & (inner > 8)] = col("#ff8a2a")
img[lava_s & (inner > 15)] = col("#ffd34a")
ground = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), "RGB")
d = ImageDraw.Draw(ground)
for _ in range(1600):
    x, y = rng.uniform(0, SS, 2)
    if not land_s[int(y), int(x)] and sd[int(y), int(x)] > 25:
        w = 9 * k
        d.arc([x - w, y - w * 0.5, x, y + w * 0.5], 200, 340, fill=(140, 205, 248), width=int(2.2 * k))
        d.arc([x, y - w * 0.5, x + w, y + w * 0.5], 200, 340, fill=(140, 205, 248), width=int(2.2 * k))
os.makedirs(OUT, exist_ok=True)
ground.resize((RES, RES), Image.LANCZOS).save(f"{OUT}/v_ground.png", optimize=True)

# logic grid: same codes as the main island, plus 9 = lava
down = lambda m: nd.zoom(m.astype(np.float32), N / SS, order=1) > 0.5
T = np.zeros((N, N), np.uint8)
lg = down(land_s)
T[lg] = 2
T[down(ash_s) & lg] = 6
T[down(sand_s) & lg] = 1
T[cone & lg] = 8
T[down(lava_s) & lg] = 9
open(f"{OUT}/v_terrain.bin", "wb").write(T.tobytes())

# snow can lie on land that is not lava/cone
snow = np.isin(T, [1, 2, 6]).astype(np.uint8) * 255
a = Image.fromarray(snow, "L").resize((384, 384), Image.BILINEAR).filter(ImageFilter.GaussianBlur(1.2))
Image.merge("LA", (Image.new("L", a.size, 255), a)).save(f"{OUT}/v_snowmask.png", optimize=True)

def W(x, y):
    return [round(float(OFF[0] + x), 1), round(float(OFF[1] + y), 1)]

def tile(x, y):
    i, j = int(x / U), int(y / U)
    return T[j, i] if 0 <= i < N and 0 <= j < N else 0

occ = np.zeros((N // 5 + 1, N // 5 + 1), bool)
def free(x, y, rad):
    gx, gy, rr = int(x / 20), int(y / 20), int(math.ceil(rad / 20))
    return not occ[max(gy - rr, 0):gy + rr + 1, max(gx - rr, 0):gx + rr + 1].any()
def take(x, y, rad):
    gx, gy, rr = int(x / 20), int(y / 20), int(math.ceil(rad / 20))
    occ[max(gy - rr, 0):gy + rr + 1, max(gx - rr, 0):gx + rr + 1] = True

def ok_ground(x, y, kinds):
    for dx, dy in ((0, 0), (14, 0), (-14, 0), (0, 14), (0, -14)):
        if tile(x + dx, y + dy) not in kinds:
            return False
    return True

objs = []
take(vx * U, vy * U - 100, VR * U * 1.05)
objs.append(["volcano", *W(vx * U, vy * U + VR * U * 0.55), 1])

def scatter(kind, count, rad, kinds, var):
    placed = 0
    for _ in range(count * 40):
        if placed >= count:
            break
        x, y = rng.uniform(30, SIZE - 30, 2)
        if not ok_ground(x, y, kinds) or not free(x, y, rad):
            continue
        take(x, y, rad)
        objs.append([kind, *W(x, y), int(rng.integers(0, var))])
        placed += 1

scatter("palm", 120, 26, [1, 2], 2)
scatter("deadtree", 60, 24, [6, 2], 2)
scatter("obsidian", 70, 22, [6], 3)
scatter("rock", 30, 22, [2, 6], 3)
scatter("bush", 50, 20, [2], 2)
scatter("tree", 40, 30, [2], 3)

deco = []
for _ in range(2200):
    x, y = rng.uniform(0, SIZE, 2)
    t2 = tile(x, y)
    if t2 == 2:
        kind = "tuft" if rng.random() < 0.7 else "flower"
        deco.append([kind, *W(x, y), int(rng.integers(0, 4))])
    elif t2 == 6 and rng.random() < 0.5:
        deco.append(["pebble", *W(x, y), 0])

sea = T == 0
dsea = nd.distance_transform_edt(~sea)
gy_, gx_ = np.gradient(dsea)
cand = np.argwhere((T == 1) & (dsea > 2) & (dsea < 5))
rng.shuffle(cand)
arrivals = []
for (y, x) in cand[:300]:
    p = W(x * U, y * U)
    if all(math.hypot(p[0] - a[0], p[1] - a[1]) > 240 for a in arrivals):
        g = np.array([gx_[y, x], gy_[y, x]]); g = -g / (np.linalg.norm(g) + 1e-6)
        arrivals.append(p + [round(float(g[0]), 3), round(float(g[1]), 3)])

info = {"name": "Volkan Adası", "off": list(OFF), "size": SIZE, "cell": U, "n": N,
        "crater": W(vx * U, vy * U - VR * U * 1.05 + VR * U * 0.55 - 0),
        "volcano": W(vx * U, vy * U + VR * U * 0.55),
        "center": W(cx * U, cy * U + 120), "arrivals": arrivals, "objects": objs, "deco": deco}
json.dump(info, open(f"{OUT}/v_island.json", "w"), separators=(",", ":"))
print("objs", len(objs), "deco", len(deco), "arrivals", len(arrivals))
