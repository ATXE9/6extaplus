"""Write world.json, map.jpg and (fallback) places.json into the Godot data folder."""
import sys, os, json, shutil, numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__))
from config import *

work, data = sys.argv[1], sys.argv[2]
os.makedirs(data, exist_ok=True)
json.dump(dict(w=W, h=H, cell=CELL, lon0=LON0, lat0=LAT0, m_per_deg_lon=M_PER_DEG_LON, m_per_deg_lat=M_PER_DEG_LAT,
               lon_min=LON_MIN, lon_max=LON_MAX, lat_min=LAT_MIN, lat_max=LAT_MAX), open(f'{data}/world.json', 'w'))
shutil.copy(f'{work}/heights.bin', f'{data}/heights.bin')
shutil.copy(f'{work}/landuse.bin', f'{data}/landuse.bin')

# Harita görüntüsü: arazi renkleri + gölgeli kabartma (+ OSM varsa yollar ve il sınırı)
h = np.fromfile(f'{work}/heights.bin', '<u2').reshape(H, W) / 10 - 100
c = np.fromfile(f'{work}/landuse.bin', np.uint8).reshape(H, W)
pal = np.array([[118, 160, 72], [46, 96, 46], [98, 170, 60], [140, 150, 80], [190, 160, 140], [150, 140, 130],
                [60, 110, 160], [210, 200, 170], [170, 175, 105], [150, 150, 155], [240, 245, 250]], np.float32)
img = pal[c]
gy, gx = np.gradient(h, CELL)
shade = np.clip(0.75 + (-gx * 0.6 + gy * 0.6) * 0.9, 0.35, 1.35)[..., None]
img = img * shade
sea = h <= 0
img[sea] = [38, 80, 120]
img = np.clip(img, 0, 255).astype(np.uint8)
S = 2
im = Image.fromarray(img).resize((W // S, H // S), Image.LANCZOS)
lines = f'{work}/map_lines.json'
if os.path.exists(lines):
    d = ImageDraw.Draw(im)
    L = json.load(open(lines))
    for kind, color, wd in [('border', (255, 230, 80), 3), ('river', (70, 140, 200), 2), ('minor', (235, 225, 210), 1), ('major', (255, 250, 240), 3)]:
        for line in L.get(kind, []):
            pts = [((x + HALF_W) / CELL / S, (z + HALF_H) / CELL / S) for x, z in line]
            if len(pts) > 1:
                d.line(pts, fill=color, width=wd)
im.save(f'{data}/map.jpg', quality=85)
if not os.path.exists(f'{data}/places.json'):
    json.dump([], open(f'{data}/places.json', 'w'))
print('ok', W, H)
