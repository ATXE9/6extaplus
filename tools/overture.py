"""Download Overture Maps layers for the Rize bbox (pyarrow over anonymous S3) into GeoParquet files."""
import sys, os, time
import pyarrow.fs as fs, pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.parquet as pq
sys.path.insert(0, os.path.dirname(__file__))
from config import *

REL = '2026-11-18.0'
LAYERS = {
    'segment': ('transportation', ['id', 'geometry', 'subtype', 'class', 'road_flags', 'names']),
    'building': ('buildings', ['id', 'geometry', 'height', 'num_floors', 'class', 'subtype', 'roof_shape', 'roof_color', 'facade_color']),
    'division': ('divisions', ['id', 'geometry', 'subtype', 'class', 'names', 'population']),
    'division_area': ('divisions', ['id', 'geometry', 'subtype', 'class', 'names', 'admin_level']),
    'land': ('base', ['id', 'geometry', 'subtype', 'class', 'names', 'elevation']),
    'water': ('base', ['id', 'geometry', 'subtype', 'class', 'names', 'is_intermittent']),
    'land_use': ('base', ['id', 'geometry', 'subtype', 'class', 'names']),
    'place': ('places', ['id', 'geometry', 'names', 'basic_category', 'confidence']),
}
out = sys.argv[1]
which = sys.argv[2:] or list(LAYERS)
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY') or None)
f = (pc.field('bbox', 'xmin') < LON_MAX) & (pc.field('bbox', 'xmax') > LON_MIN) & \
    (pc.field('bbox', 'ymin') < LAT_MAX) & (pc.field('bbox', 'ymax') > LAT_MIN)
for name in which:
    theme, cols = LAYERS[name]
    t = time.time()
    d = ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme={theme}/type={name}/', filesystem=s3, format='parquet')
    have = set(d.schema.names)
    tb = d.to_table(filter=f, columns=[c for c in cols if c in have])
    pq.write_table(tb, f'{out}/{name}.parquet')
    print(name, tb.num_rows, f'{time.time() - t:.0f}s', flush=True)
