"""Ada Hayati: generates the island once at build time.
Outputs data/ground.png (render), data/terrain.png (logic grid), data/objects.json."""
import json, math, sys, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

OUT = sys.argv[1] if len(sys.argv) > 1 else "data"
rng = np.random.default_rng(20261210)
N = 1200          # logic grid
U = 4.0           # world units per cell  -> world 4800
WORLD = N * U
SS = 4096         # supersampled render
RES = 2048        # final ground texture
k = SS / WORLD    # px per world unit at supersample

def fbm(n, scales, weights):
    out = np.zeros((n, n), np.float32)
    for s, w in zip(scales, weights):
        a = rng.standard_normal((n, n)).astype(np.float32)
        a = nd.gaussian_filter(a, s, mode="wrap")
        a /= a.std() + 1e-6
        out += w * a
    return out

# ---------------- height / island shape ----------------
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
cx, cy = N / 2, N / 2 + 20
dx, dy = (xx - cx) / (N * 0.40), (yy - cy) / (N * 0.38)
r = np.sqrt(dx * dx + dy * dy)
noise = fbm(N, [90, 40, 14], [1.0, 0.45, 0.15])
h = 1.0 - r + 0.16 * noise
land = h > 0.0
lab, nl = nd.label(land)
sizes = nd.sum(land, lab, range(1, nl + 1))
land = lab == (1 + int(np.argmax(sizes)))
land = nd.binary_fill_holes(land)
dist_coast = nd.distance_transform_edt(land)            # cells from sea
sea_dist = nd.distance_transform_edt(~land)
sand = land & (dist_coast < 9 + 4 * (noise > 0.3))

def W(p):  # cell -> world
    return (p[0] * U, p[1] * U)

def random_land(mind=40, cond=None, tries=5000):
    for _ in range(tries):
        x, y = rng.integers(0, N, 2)
        if dist_coast[y, x] >= mind and (cond is None or cond(x, y)):
            return int(x), int(y)
    raise RuntimeError("no land")

# ---------------- mountains (north) ----------------
mountains = []
north_band = [(x, y) for y in range(0, N, 6) for x in range(0, N, 6)
              if land[y, x] and dist_coast[y, x] > 45 and y < cy - N * 0.17]
rng.shuffle(north_band)
for (x, y) in north_band:
    if len(mountains) >= 7:
        break
    if all(math.hypot(x - m[0], y - m[1]) > 85 for m in mountains):
        mountains.append((x, y, float(rng.uniform(0.9, 1.5))))
mountains.sort(key=lambda m: m[1])
rock_zone = np.zeros((N, N), bool)
rnoise = fbm(N, [10], [1.0])
for (x, y, s) in mountains:
    ex, ey = (xx - x) / (62 * s), (yy - (y - 22 * s)) / (44 * s)
    rock_zone |= np.sqrt(ex * ex + ey * ey) + 0.18 * rnoise < 1.0
rock_zone &= land & ~sand

# ---------------- river + lake ----------------
src = min(mountains, key=lambda m: abs(m[0] - cx)) if mountains else (cx, cy - 300, 1)
# start just below the mountain base, flowing to the south-east coast
start = np.array([src[0] + 50 * src[2], src[1] + 4], np.float32)
coast_pts = np.argwhere(land & (dist_coast < 2) & (yy > cy) & (xx > cx + 120))
tgt = coast_pts[rng.integers(len(coast_pts))][::-1].astype(np.float32)
pts = [start.copy()]
p = start.copy()
ang_noise = 0.0
while True:
    d = tgt - p
    L = np.linalg.norm(d)
    if L < 6:
        break
    ang_noise = 0.85 * ang_noise + rng.normal(0, 0.35)
    a = math.atan2(d[1], d[0]) + max(-1.0, min(1.0, ang_noise))
    p = p + 6 * np.array([math.cos(a), math.sin(a)], np.float32)
    pts.append(p.copy())
    if len(pts) > 600:
        break
# push the river a few cells out to sea so it reaches the water
dvec = pts[-1] - pts[-2]
for i in range(1, 8):
    pts.append(pts[-1] + dvec)
river = np.array(pts)
river = nd.gaussian_filter1d(river, 2.0, axis=0)
lake_i = int(len(river) * 0.42)
lake_c = river[lake_i]
lake_r = 30.0
pond_c = None

# ---------------- points of interest & paths ----------------
jail = None
for _ in range(4000):
    x, y = random_land(80)
    if abs(x - cx) < 160 and abs(y - (cy + 40)) < 160 and not rock_zone[y, x] \
       and min(np.hypot(river[:, 0] - x, river[:, 1] - y)) > 70:
        jail = (x, y); break
pond_c = None
for _ in range(4000):
    x, y = random_land(60)
    if x < cx - 150 and not rock_zone[y, x] and math.hypot(x - jail[0], y - jail[1]) > 150:
        pond_c = (x, y); break
beach_dock = None
cand = np.argwhere(sand & (dist_coast > 3) & (yy > cy + 150) & (xx < cx + 60) & (xx > cx - 200))
b = cand[rng.integers(len(cand))]
beach_dock = (int(b[1]), int(b[0]))

def curve(a, b, wig=26):
    a, b = np.array(a, np.float32), np.array(b, np.float32)
    L = np.linalg.norm(b - a)
    n = max(8, int(L / 5))
    t = np.linspace(0, 1, n)[:, None]
    base = a + (b - a) * t
    nrm = np.array([-(b - a)[1], (b - a)[0]]) / (L + 1e-6)
    off = nd.gaussian_filter1d(rng.normal(0, 1, n), n / 6) * wig * (n / 6) ** 0.5
    off *= np.sin(np.pi * t[:, 0])
    return base + nrm * off[:, None]

mnt_foot = (mountains[0][0], mountains[0][1] + 25) if mountains else (cx, cy - 250)
pois = [jail, (int(lake_c[0] - lake_r - 12), int(lake_c[1])), beach_dock, pond_c,
        (int(mnt_foot[0]), int(mnt_foot[1])),
        random_land(60, lambda x, y: x > cx + 150 and not rock_zone[y, x]),
        random_land(60, lambda x, y: y > cy + 200)]
edges = [(0, 1), (0, 2), (0, 3), (0, 4), (1, 5), (2, 6), (3, 4)]
paths = [curve(pois[a], pois[b]) for a, b in edges]

# ---------------- rasterize masks at supersample ----------------
def up(mask_or_field, order=1):
    z = SS / N
    return nd.zoom(mask_or_field.astype(np.float32), z, order=order)

hs = up(h.astype(np.float32) * land + (~land) * -0.2, 1)
# anti-aliased coast from the smooth field
land_s = (up(nd.gaussian_filter(land.astype(np.float32), 1.5)) > 0.5)
sand_s = (up(nd.gaussian_filter(sand.astype(np.float32), 1.5)) > 0.5) & land_s

def draw_poly_mask(lines, width_world, size=SS):
    im = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(im)
    for line in lines:
        pts = [(float(x) * U * k, float(y) * U * k) for x, y in line]
        wpx = width_world * k
        d.line(pts, fill=255, width=int(wpx), joint="curve")
        for (x, y) in pts[::3] + [pts[-1]]:
            d.ellipse([x - wpx / 2, y - wpx / 2, x + wpx / 2, y + wpx / 2], fill=255)
    return np.array(im) > 127

def circle_mask(c, rad_world):
    im = Image.new("L", (SS, SS), 0)
    d = ImageDraw.Draw(im)
    x, y = c[0] * U * k, c[1] * U * k
    rr = rad_world * k
    d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=255)
    return np.array(im) > 127

river_w = 60.0
water_s = draw_poly_mask([river], river_w) | circle_mask(lake_c, lake_r * U) | circle_mask(pond_c, 22 * U)
water_s &= land_s
path_s = draw_poly_mask(paths, 34.0) & land_s & ~water_s
rock_s = up(nd.gaussian_filter(rock_zone.astype(np.float32), 3)) > 0.5
forest_f = fbm(N, [30, 10], [1, 0.3])
forest = (forest_f > 0.55) & land & ~sand & ~rock_zone
for (px, py) in [jail]:
    forest &= np.hypot(xx - px, yy - py) > 70
forest_s = up(nd.gaussian_filter(forest.astype(np.float32), 2)) > 0.5
patch_f = up(fbm(N, [14], [1.0]))

# ---------------- compose colour ----------------
def col(hexs):
    return np.array([int(hexs[i:i + 2], 16) for i in (1, 3, 5)], np.float32)

img = np.zeros((SS, SS, 3), np.float32)
sd = nd.distance_transform_edt(~land_s) / k   # world units to coast (sea side)
deep, shallow = col("#3f9ee6"), col("#62bdf2")
t = np.clip(sd / 220.0, 0, 1)[..., None]
img[:] = shallow * (1 - t) + deep * t
foam = (~land_s) & (sd < 7)
img[foam] = col("#d9f2ff")
img[land_s] = col("#7cc653")
img[land_s & (patch_f > 0.6)] = col("#73bd4c")
img[land_s & (patch_f < -0.9)] = col("#84cd5a")
img[forest_s] = col("#5fa843")
img[forest_s & (patch_f > 0.4)] = col("#5aa03f")
img[rock_s] = col("#8fae6c")
img[sand_s] = col("#ecd9a0")
wet = sand_s & (nd.distance_transform_edt(land_s) / k < 14)
img[wet] = col("#d9c68c")
# water body: bank, outline, body, highlight band
bank = nd.binary_dilation(water_s, iterations=int(9 * k)) & land_s & ~water_s
img[bank] = col("#d8c48b")
edge = nd.binary_dilation(water_s, iterations=int(3 * k)) & ~water_s & land_s
img[edge] = col("#2f5b84")
inner = nd.distance_transform_edt(water_s) / k
img[water_s] = col("#4aa3ea")
img[water_s & (inner > 12) & (inner < 20)] = col("#8fd0fb")
img[water_s & (inner >= 20)] = col("#59b2f0")
# paths: outline, fill, dashed centre
pedge = nd.binary_dilation(path_s, iterations=int(3 * k)) & ~path_s & land_s & ~water_s & ~bank
img[pedge] = col("#b8955f")
img[path_s] = col("#e3c991")
img = np.clip(img, 0, 255).astype(np.uint8)
ground = Image.fromarray(img, "RGB")
# dashed centre lines and sea wave marks drawn at supersample
d = ImageDraw.Draw(ground)
for line in paths:
    pts = [(x * U * k, y * U * k) for x, y in line]
    acc = 0.0
    for i in range(1, len(pts)):
        x0, y0 = pts[i - 1]; x1, y1 = pts[i]
        seg = math.hypot(x1 - x0, y1 - y0)
        if (acc // (14 * k)) % 2 == 0:
            xi, yi = int(x0), int(y0)
            if 0 <= xi < SS and 0 <= yi < SS and path_s[yi, xi]:
                d.line([(x0, y0), (x1, y1)], fill=(201, 172, 116), width=int(3 * k))
        acc += seg
for _ in range(2600):
    x, y = rng.uniform(0, SS, 2)
    if not land_s[int(y), int(x)] and sd[int(y), int(x)] > 25:
        w = 9 * k
        d.arc([x - w, y - w * 0.5, x, y + w * 0.5], 200, 340, fill=(140, 205, 248), width=int(2.2 * k))
        d.arc([x, y - w * 0.5, x + w, y + w * 0.5], 200, 340, fill=(140, 205, 248), width=int(2.2 * k))
ground = ground.resize((RES, RES), Image.LANCZOS)
os.makedirs(OUT, exist_ok=True)
ground.save(f"{OUT}/ground.png", optimize=True)

# ---------------- logic grid ----------------
def down(mask):
    z = N / SS
    return nd.zoom(mask.astype(np.float32), z, order=1) > 0.5

T = np.zeros((N, N), np.uint8)       # 0 sea
landg = down(land_s)
T[landg] = 2                          # grass
T[down(forest_s) & landg] = 3
T[down(sand_s) & landg] = 1
T[down(rock_s) & landg] = 6
T[down(path_s) & landg] = 5
T[down(water_s) & landg] = 4          # fresh water

# bridges where paths cross water
objs = []
bridges = []
for line in paths:
    inw = False
    for i in range(len(line)):
        x, y = int(line[i][0]), int(line[i][1])
        w = down(water_s)[y, x] if False else water_s[int(y * U * k), int(x * U * k)]
        if w and not inw:
            j = i
            while j < len(line) and water_s[int(line[j][1] * U * k), int(line[j][0] * U * k)]:
                j += 1
            j = min(j, len(line) - 1)
            a, b = line[max(i - 2, 0)], line[j]
            mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            ang = math.atan2(b[1] - a[1], b[0] - a[0])
            ln = math.hypot(b[0] - a[0], b[1] - a[1]) * U + 30
            bridges.append([round(float(mx * U),1), round(float(my * U),1), round(float(ang),3), round(float(ln),1)])
            # make bridge walkable in the logic grid
            for s in np.linspace(0, 1, 60):
                bx, by = a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s
                T[max(int(by) - 3, 0):int(by) + 4, max(int(bx) - 3, 0):int(bx) + 4][
                    T[max(int(by) - 3, 0):int(by) + 4, max(int(bx) - 3, 0):int(bx) + 4] == 4] = 7
            inw = True
        elif not w:
            inw = False

# ---------------- objects ----------------
occ = np.zeros((N // 5 + 1, N // 5 + 1), bool)   # 20-unit occupancy
def free(x, y, rad):
    gx, gy, rr = int(x / 20), int(y / 20), int(math.ceil(rad / 20))
    return not occ[max(gy - rr, 0):gy + rr + 1, max(gx - rr, 0):gx + rr + 1].any()
def take(x, y, rad):
    gx, gy, rr = int(x / 20), int(y / 20), int(math.ceil(rad / 20))
    occ[max(gy - rr, 0):gy + rr + 1, max(gx - rr, 0):gx + rr + 1] = True

def tile(x, y):
    i, j = int(x / U), int(y / U)
    if 0 <= i < N and 0 <= j < N:
        return T[j, i]
    return 0

def clear_of(x, y):
    # keep clearings around the jail and away from paths/water edges
    if math.hypot(x - jail[0] * U, y - jail[1] * U) < 230:
        return False
    for dx2, dy2 in ((0, 0), (14, 0), (-14, 0), (0, 14), (0, -14)):
        if tile(x + dx2, y + dy2) in (0, 4, 5, 7, 1):
            return False
    return True

for (x, y, s) in mountains:
    objs.append(["mountain", round(float(x * U), 1), round(float(y * U), 1), round(float(s), 2)])
    take(x * U, y * U - 60 * s, 170 * s)
# make mountain footprints unwalkable
for (x, y, s) in mountains:
    hw = 44 * s
    for jj in range(int(y - 70 * s), int(y + 2)):
        frac = (y - jj) / (70 * s)
        w2 = hw * (1 - frac)
        T[max(jj, 0), max(int(x - w2), 0):int(x + w2)] = 8

def scatter(kind, count, rad, cond, var=1):
    placed = 0
    for _ in range(count * 30):
        if placed >= count:
            break
        x, y = rng.uniform(40, WORLD - 40, 2)
        if not cond(x, y) or not free(x, y, rad):
            continue
        take(x, y, rad)
        objs.append([kind, round(float(x), 1), round(float(y), 1), int(rng.integers(0, var))])
        placed += 1

is_forest = lambda x, y: tile(x, y) == 3 and clear_of(x, y)
is_grass = lambda x, y: tile(x, y) == 2 and clear_of(x, y)
is_rocky = lambda x, y: tile(x, y) == 6 and clear_of(x, y)
scatter("pine", 520, 26, lambda x, y: (is_forest(x, y) or is_rocky(x, y)) and rng.random() < 0.8, 3)
scatter("tree", 320, 30, is_forest, 3)
scatter("pine", 90, 26, is_grass, 3)
scatter("tree", 90, 30, is_grass, 3)
scatter("fruit", 70, 30, is_grass, 2)
scatter("bush", 230, 20, lambda x, y: is_grass(x, y) or is_forest(x, y), 2)
scatter("rock", 110, 22, lambda x, y: is_rocky(x, y) or (is_grass(x, y) and rng.random() < 0.3), 3)
scatter("log", 25, 30, lambda x, y: is_forest(x, y) or is_grass(x, y), 2)

# flat decorations (drawn by chunk nodes, no collision)
deco = []
for _ in range(9000):
    x, y = rng.uniform(0, WORLD, 2)
    t2 = tile(x, y)
    if t2 in (2, 3, 6):
        rnd = rng.random()
        kind = "tuft" if rnd < 0.5 else ("flower" if rnd < 0.88 else ("mush" if rnd < 0.95 else "pebble"))
        deco.append([kind, round(float(x), 1), round(float(y), 1), int(rng.integers(0, 4))])
# lilies and reeds on lakes/pond
for c, rr in ((lake_c, lake_r * U), (pond_c, 22 * U)):
    for _ in range(14):
        a, dd = rng.uniform(0, 6.28), rng.uniform(0.3, 0.85) * rr
        deco.append(["lily", round(float(c[0] * U + math.cos(a) * dd), 1), round(float(c[1] * U + math.sin(a) * dd), 1), int(rng.integers(0, 4))])
    for _ in range(26):
        a = rng.uniform(0, 6.28)
        objs.append(["reed", round(float(c[0] * U + math.cos(a) * (rr + 16)), 1), round(float(c[1] * U + math.sin(a) * (rr + 16)), 1), int(rng.integers(0, 3))])

# beach arrival points: sand cells near the sea, with outward direction
arrivals = []
sea_g = (T == 0)
dsea = nd.distance_transform_edt(~sea_g)
gy_, gx_ = np.gradient(dsea)
cand = np.argwhere((T == 1) & (dsea > 2) & (dsea < 5))
rng.shuffle(cand)
for (y, x) in cand[:400]:
    if all(math.hypot(x * U - a[0], y * U - a[1]) > 260 for a in arrivals):
        g = np.array([gx_[y, x], gy_[y, x]]); g = -g / (np.linalg.norm(g) + 1e-6)
        arrivals.append([round(float(x * U), 1), round(float(y * U), 1), round(float(g[0]), 3), round(float(g[1]), 3)])

open(f"{OUT}/terrain.bin", "wb").write(T.tobytes())
info = {
    "world": WORLD, "cell": U, "n": N,
    "jail": [float(jail[0] * U), float(jail[1] * U)],
    "waterfall": [float(river[0][0] * U), float(river[0][1] * U)],
    "bridges": bridges, "arrivals": arrivals,
    "objects": objs, "deco": deco,
}
with open(f"{OUT}/island.json", "w") as f:
    json.dump(info, f, separators=(",", ":"))
print("objects", len(objs), "deco", len(deco), "bridges", len(bridges), "arrivals", len(arrivals))
