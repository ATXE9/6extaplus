# Rity - shared world configuration (Rize bounding box and local grid)
import math
LON_MIN, LON_MAX = 40.30, 41.45
LAT_MIN, LAT_MAX = 40.50, 41.33
LON0 = (LON_MIN + LON_MAX) / 2
LAT0 = (LAT_MIN + LAT_MAX) / 2
M_PER_DEG_LAT = 111_132.0
M_PER_DEG_LON = 111_320.0 * math.cos(math.radians(LAT0))
CELL = 25.0  # metres per heightmap texel
W = int(round((LON_MAX - LON_MIN) * M_PER_DEG_LON / CELL))
H = int(round((LAT_MAX - LAT_MIN) * M_PER_DEG_LAT / CELL))
# world X grows east, world Z grows south; (0,0) is the bbox centre
HALF_W = W * CELL / 2
HALF_H = H * CELL / 2

def lonlat_to_world(lon, lat):
    return ((lon - LON0) * M_PER_DEG_LON, -(lat - LAT0) * M_PER_DEG_LAT)

def lonlat_to_px(lon, lat):
    x, z = lonlat_to_world(lon, lat)
    return ((x + HALF_W) / CELL, (z + HALF_H) / CELL)
