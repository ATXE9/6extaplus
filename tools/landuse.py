"""Land-cover class map for Rity (uint8, same grid as heights.bin).
Base: ESA WorldCover 10 m (2021). Optional OSM overlay raster (osm_landuse.bin) wins where set (non-255).
Classes: 0 meadow, 1 forest, 2 tea, 3 farm/hazelnut, 4 town, 5 rock, 6 water, 7 sand, 8 alpine grass, 9 industrial, 10 snow"""
import sys, os, numpy as np, rasterio
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_bounds
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from config import *

wc_path, heights_path, out = sys.argv[1:4]
osm_overlay = sys.argv[4] if len(sys.argv) > 4 else None
dst = np.zeros((H, W), np.uint8)
with rasterio.open(wc_path) as src:
    reproject(rasterio.band(src, 1), dst, dst_transform=from_bounds(LON_MIN, LAT_MIN, LON_MAX, LAT_MAX, W, H),
              dst_crs='EPSG:4326', resampling=Resampling.mode)
h = np.fromfile(heights_path, '<u2').reshape(H, W) / 10 - 100
c = np.zeros((H, W), np.uint8)
c[dst == 10] = 1
c[dst == 20] = np.where(h[dst == 20] < 900, 2, 8)
c[dst == 30] = np.where(h[dst == 30] < 1500, 0, 8)
c[dst == 40] = np.where(h[dst == 40] < 1000, 2, 3)
c[dst == 50] = 4
c[dst == 60] = 5
c[dst == 70] = 10
c[dst == 80] = 6
c[(dst == 90) | (dst == 100)] = 8
c[h <= 0.5] = 6
# Rize's low slopes are mostly tea gardens, which WorldCover reports as trees/cropland.
# Turn part of the low-altitude forest into tea using a smooth random blob field.
from scipy.ndimage import gaussian_filter
rng = np.random.default_rng(7)
blob = gaussian_filter(rng.random((H, W)).astype(np.float32), 6)
blob = (blob - blob.mean()) / blob.std()
gy, gx = np.gradient(h, CELL)
slope = np.degrees(np.arctan(np.hypot(gx, gy)))
tea_bias = np.clip((750 - h) / 400, 0, 1) * 1.6 - 0.6  # strong below ~350 m, fades out by 750 m
tea = (c == 1) & (h > 3) & (slope < 38) & (blob < tea_bias)
c[tea] = 2
if osm_overlay and os.path.exists(osm_overlay):
    o = np.fromfile(osm_overlay, np.uint8).reshape(H, W)
    m = o != 255
    # yerleşim alanı poligonları ormanı / çay bahçesini ezmesin
    m &= ~((o == 4) & np.isin(c, [1, 2, 5]))
    c[m] = o[m]
c.tofile(out)
print('classes', np.bincount(c.ravel(), minlength=11))
