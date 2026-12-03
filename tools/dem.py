"""Build the Rity heightmap from Copernicus GLO-30 DEM tiles.
Output: heights.bin (uint16 little-endian, (h+100)*10), W*H row-major, north row first."""
import sys, glob, numpy as np, rasterio
from rasterio.merge import merge
from scipy.ndimage import map_coordinates
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from config import *

src_dir, out = sys.argv[1], sys.argv[2]
srcs = [rasterio.open(p) for p in sorted(glob.glob(src_dir + '/*.tif'))]
mosaic, tr = merge(srcs, bounds=(LON_MIN - .01, LAT_MIN - .01, LON_MAX + .01, LAT_MAX + .01))
dem = mosaic[0].astype(np.float32)
dem[~np.isfinite(dem)] = 0
inv = ~tr
xs = LON_MIN + (np.arange(W) + .5) * (LON_MAX - LON_MIN) / W
ys = LAT_MAX - (np.arange(H) + .5) * (LAT_MAX - LAT_MIN) / H
LX, LY = np.meshgrid(xs, ys)
col, row = inv * (LX, LY)
h = map_coordinates(dem, [row - .5, col - .5], order=3, mode='nearest')
h = np.clip(h, -100, 6000)
# Copernicus marks open sea as ~0; push it down so a sea floor exists below the water plane
sea = h <= 0.5
from scipy.ndimage import distance_transform_edt
d = distance_transform_edt(sea)
h[sea] = -np.minimum(2 + d[sea] * 1.5, 60)
q = np.round((h + 100) * 10).astype('<u2')
q.tofile(out)
print('grid', W, H, 'min', h.min(), 'max', h.max(), '->', out)
