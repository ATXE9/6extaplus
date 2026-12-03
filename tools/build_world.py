"""Overture verisinden Rity oyun verisi üretir:
chunks.bin (yollar, dereler, binalar; 1 km parçalar), places.json, osm_landuse.bin (arazi örtüsü katmanı), map_lines.json."""
import sys, os, json, struct, math, numpy as np, geopandas as gpd
from shapely.geometry import LineString, MultiLineString, Polygon, MultiPolygon, Point
from shapely import simplify
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__))
from config import *

ov, work, data = sys.argv[1:4]
CS = 1000.0
NCX, NCZ = math.ceil(W * CELL / CS), math.ceil(H * CELL / CS)
OX, OZ = -HALF_W, -HALF_H
heights = np.fromfile(f'{work}/heights.bin', '<u2').reshape(H, W) / 10 - 100

def to_world(coords):
    a = np.asarray(coords, dtype=np.float64)[:, :2]
    return np.stack([(a[:, 0] - LON0) * M_PER_DEG_LON, -(a[:, 1] - LAT0) * M_PER_DEG_LAT], 1)

def h_at(x, z):
    i = int(np.clip((x + HALF_W) / CELL, 0, W - 1)); j = int(np.clip((z + HALF_H) / CELL, 0, H - 1))
    return float(heights[j, i])

def chunk_of(x, z):
    return int((x - OX) // CS), int((z - OZ) // CS)

def lines(geom):
    if geom is None: return []
    if isinstance(geom, LineString): return [geom]
    if isinstance(geom, MultiLineString): return list(geom.geoms)
    return []

def densify(pts, step=40.0):
    out = [pts[0]]
    for a, b in zip(pts[:-1], pts[1:]):
        d = np.hypot(*(b - a)); n = max(1, int(math.ceil(d / step)))
        for k in range(1, n + 1):
            out.append(a + (b - a) * k / n)
    return np.array(out)

def split_by_chunk(pts):
    """Parçaları, segment orta noktasının düştüğü 1 km'lik kareye göre böl."""
    pieces = []
    cur, ck = [pts[0]], None
    for a, b in zip(pts[:-1], pts[1:]):
        m = (a + b) / 2; k = chunk_of(*m)
        if ck is None: ck = k
        if k != ck:
            pieces.append((ck, np.array(cur))); cur = [a]; ck = k
        cur.append(b)
    if len(cur) > 1: pieces.append((ck, np.array(cur)))
    return pieces

chunks = {}  # (cx,cz) -> dict(roads=[], water=[], bld=[])
def C(k):
    return chunks.setdefault(k, {'roads': [], 'water': [], 'bld': []})

map_lines = {'major': [], 'minor': [], 'river': [], 'border': []}

# ---- yollar
ROAD = {'motorway': 0, 'trunk': 0, 'primary': 1, 'secondary': 2, 'tertiary': 3, 'residential': 4, 'unclassified': 4,
        'living_street': 4, 'unknown': 4, 'pedestrian': 4, 'service': 5, 'track': 6, 'path': 7, 'footway': 7,
        'steps': 7, 'cycleway': 7, 'bridleway': 7}
seg = gpd.read_parquet(f'{ov}/segment.parquet')
seg = seg[seg['subtype'] == 'road']
nr = 0
for geom, cls, flags in zip(seg.geometry, seg['class'], seg['road_flags']):
    t = ROAD.get(cls)
    if t is None: continue
    fl = 0
    if flags is not None:
        for f in flags:
            vals = f.get('values')
            vals = [] if vals is None else list(vals)
            btw = f.get('between')
            cover = 1.0 if btw is None else (btw[1] - btw[0])
            if cover > 0.5:
                if 'is_bridge' in vals: fl |= 1
                if 'is_tunnel' in vals: fl |= 2
    for ln in lines(geom):
        pts = to_world(ln.coords)
        if len(pts) < 2: continue
        if t <= 3: map_lines['major' if t <= 2 else 'minor'].append(np.round(pts[::2] if len(pts) > 4 else pts, 1).tolist())
        elif t == 4: map_lines['minor'].append(np.round(pts[[0, -1]], 1).tolist() if len(pts) < 3 else np.round(pts[::3], 1).tolist())
        for k, piece in split_by_chunk(densify(pts)):
            C(k)['roads'].append((t, fl, piece)); nr += 1
print('road pieces', nr)

# ---- dereler (çizgi)
wat = gpd.read_parquet(f'{ov}/water.parquet')
WW = {'river': 14, 'stream': 3, 'canal': 4}
nw = 0
for geom, sub, cls in zip(wat.geometry, wat['subtype'], wat['class']):
    if sub not in WW: continue
    wd = WW[sub] if cls not in ('ditch', 'drain') else 2
    for ln in lines(geom):
        pts = to_world(ln.coords)
        if len(pts) < 2: continue
        if sub == 'river': map_lines['river'].append(np.round(pts[::2], 1).tolist())
        for k, piece in split_by_chunk(densify(pts)):
            C(k)['water'].append((0 if sub == 'river' else 1, wd, piece)); nw += 1
print('water pieces', nw)

# ---- arazi örtüsü katmanı (25 m)
overlay = Image.new('L', (W, H), 255)
dr = ImageDraw.Draw(overlay)
def polys(geom):
    if isinstance(geom, Polygon): return [geom]
    if isinstance(geom, MultiPolygon): return list(geom.geoms)
    return []
def draw(geom, val):
    for p in polys(geom):
        ext = to_world(p.exterior.coords)
        xy = [((x + HALF_W) / CELL, (z + HALF_H) / CELL) for x, z in ext]
        if len(xy) >= 3: dr.polygon(xy, fill=val)
        for hole in p.interiors:
            hx = [((x + HALF_W) / CELL, (z + HALF_H) / CELL) for x, z in to_world(hole.coords)]
            if len(hx) >= 3: dr.polygon(hx, fill=255)
land = gpd.read_parquet(f'{ov}/land.parquet')
for geom, sub, cls in zip(land.geometry, land['subtype'], land['class']):
    if cls in ('bare_rock', 'scree'): draw(geom, 5)
    elif cls == 'glacier': draw(geom, 10)
lu = gpd.read_parquet(f'{ov}/land_use.parquet')
LU = {'residential': 4, 'industrial': 9, 'commercial': 9, 'retail': 4, 'orchard': 2, 'farmland': 3, 'cemetery': 0,
      'school': 4, 'hospital': 4, 'park': 0, 'pitch': 0, 'quarry': 5}
for geom, cls in zip(lu.geometry, lu['class']):
    if cls in LU: draw(geom, LU[cls])
for geom, sub in zip(wat.geometry, wat['subtype']):
    if sub in ('water', 'lake', 'reservoir', 'pond', 'river') and geom.geom_type in ('Polygon', 'MultiPolygon'):
        draw(geom, 6)
ov_arr = np.array(overlay, np.uint8)
# çay bahçesi (orchard) sadece 900 m altında
ov_arr[(ov_arr == 2) & (heights > 900)] = 3
ov_arr.tofile(f'{work}/osm_landuse.bin')

# ---- binalar
bld = gpd.read_parquet(f'{ov}/building.parquet')
lu_now = np.fromfile(f'{work}/landuse.bin', np.uint8).reshape(H, W) if os.path.exists(f'{work}/landuse.bin') else None
nb = 0
rng = np.random.default_rng(3)
for geom, hgt, nf, cls, sub in zip(bld.geometry, bld['height'], bld['num_floors'], bld['class'], bld['subtype']):
    ps = polys(geom)
    if not ps: continue
    p = max(ps, key=lambda q: q.area)
    pts = to_world(p.exterior.coords)[:-1]
    if len(pts) < 3: continue
    poly = Polygon(pts)
    if poly.area < 8: continue
    poly = simplify(poly, 0.4)
    if poly.is_empty or poly.geom_type != 'Polygon': continue
    pts = np.array(poly.exterior.coords)[:-1]
    if len(pts) < 3 or len(pts) > 60: continue
    cx, cz = pts.mean(0)
    if not (-HALF_W < cx < HALF_W and -HALF_H < cz < HALF_H): continue
    kind = 0
    if cls in ('apartments', 'dormitory', 'hotel', 'hospital', 'university', 'public'): kind = 1
    if cls == 'mosque' or sub == 'religious': kind = 2
    if sub in ('industrial', 'commercial') or cls in ('industrial', 'commercial', 'warehouse'): kind = 3
    if nf is not None and not np.isnan(nf): lv = int(nf)
    elif hgt is not None and not np.isnan(hgt): lv = max(1, int(round(hgt / 3)))
    else:
        town = lu_now is not None and lu_now[min(H - 1, int((cz + HALF_H) / CELL)), min(W - 1, int((cx + HALF_W) / CELL))] == 4
        area = poly.area
        if kind == 1: lv = int(rng.integers(4, 8))
        elif kind == 2: lv = 2
        elif kind == 3: lv = 2
        elif town and area > 150: lv = int(rng.integers(3, 7))
        elif area > 120: lv = int(rng.integers(2, 4))
        else: lv = int(rng.integers(1, 3))
    lv = int(np.clip(lv, 1, 30))
    C(chunk_of(cx, cz))['bld'].append((lv, kind, pts)); nb += 1
print('buildings', nb)

# ---- chunks.bin
blobs = {}
for k, c in chunks.items():
    if not (0 <= k[0] < NCX and 0 <= k[1] < NCZ): continue
    b = bytearray()
    b += struct.pack('<I', len(c['roads']))
    for t, fl, pts in c['roads']:
        b += struct.pack('<BBH', t, fl, len(pts)) + pts.astype('<f4').tobytes()
    b += struct.pack('<I', len(c['water']))
    for t, wd, pts in c['water']:
        b += struct.pack('<BBH', t, wd, len(pts)) + pts.astype('<f4').tobytes()
    b += struct.pack('<I', len(c['bld']))
    for lv, kind, pts in c['bld']:
        b += struct.pack('<BBH', lv, kind, len(pts)) + pts.astype('<f4').tobytes()
    blobs[k] = bytes(b)
hdr = b'RITY' + struct.pack('<IHHfff', 1, NCX, NCZ, CS, OX, OZ)
table = bytearray(); body = bytearray(); base = len(hdr) + NCX * NCZ * 8
for j in range(NCZ):
    for i in range(NCX):
        bl = blobs.get((i, j), b'')
        table += struct.pack('<II', base + len(body) if bl else 0, len(bl)); body += bl
open(f'{data}/chunks.bin', 'wb').write(hdr + table + body)
print('chunks.bin', len(hdr + table + body) // 1024, 'KB')

# ---- yerler
places = []
def add_place(name, t, x, z, e=None):
    if not name or not (-HALF_W < x < HALF_W and -HALF_H < z < HALF_H): return
    d = dict(n=name, t=t, x=round(float(x), 1), z=round(float(z), 1))
    if e is not None: d['e'] = int(e)
    places.append(d)
div = gpd.read_parquet(f'{ov}/division.parquet')
for geom, sub, cls, names in zip(div.geometry, div['subtype'], div['class'], div['names']):
    if sub != 'locality' or geom is None: continue
    pt = geom.centroid if geom.geom_type != 'Point' else geom
    (x, z), = to_world([pt.coords[0]])
    add_place(names['primary'] if names is not None else None, cls if cls in ('city', 'town', 'village', 'hamlet') else 'hamlet', x, z)
for geom, cls, names, ele in zip(land.geometry, land['class'], land['names'], land['elevation']):
    if cls == 'peak' and names is not None and names.get('primary'):
        (x, z), = to_world([geom.coords[0]])
        add_place(names['primary'], 'peak', x, z, ele if ele is not None and not np.isnan(ele) else h_at(x, z))
for geom, cls, names in zip(wat.geometry, wat['class'], wat['names']):
    if names is not None and names.get('primary') and (cls in ('waterfall', 'lake') or geom.geom_type == 'Point'):
        pt = geom.representative_point()
        (x, z), = to_world([pt.coords[0]])
        add_place(names['primary'], 'spot' if cls == 'waterfall' else 'lake', x, z)
poi = gpd.read_parquet(f'{ov}/place.parquet')
SPOT = {'historic_site', 'landmark_and_historical_building', 'waterfall', 'tourist_attraction', 'castle', 'viewpoint',
        'monument', 'bridge', 'lake', 'national_park', 'nature_reserve', 'mountain'}
seen = set((p['n'], p['t']) for p in places)
for geom, names, cat, conf in zip(poi.geometry, poi['names'], poi['basic_category'], poi['confidence']):
    if cat not in SPOT or conf < 0.5 or names is None: continue
    n = names.get('primary')
    if not n or (n, 'spot') in seen: continue
    # sadece Latin/Türkçe harfli, düzgün isimler
    if any(ord(ch) > 0x17F for ch in n) or any(ch.isdigit() for ch in n) or n.lower().startswith('waterfall'): continue
    if any(p['n'] == n for p in places): continue
    seen.add((n, 'spot'))
    (x, z), = to_world([geom.coords[0]])
    add_place(n, 'spot', x, z)
json.dump(places, open(f'{data}/places.json', 'w'), ensure_ascii=False)
print('places', len(places))

# ---- il sınırı (harita için)
da = gpd.read_parquet(f'{ov}/division_area.parquet')
rz = da[(da['subtype'] == 'region') & da['names'].apply(lambda n: n is not None and n.get('primary') == 'Rize')]
for geom in rz.geometry:
    for p in polys(geom):
        map_lines['border'].append(np.round(to_world(p.exterior.coords)[::3], 1).tolist())
print('border rings', len(map_lines['border']))
json.dump(map_lines, open(f'{work}/map_lines.json', 'w'))
