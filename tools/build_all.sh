#!/bin/bash
# Rity harita verisini sıfırdan üretir.
# Kullanım: tools/build_all.sh <çalışma klasörü>   (çıktı: rity/data)
set -e
T=$(cd "$(dirname "$0")" && pwd)
WORK=${1:-/tmp/rity-work}
DATA="$T/../rity/data"
mkdir -p "$WORK"/{dem,wc,ov} "$DATA"
cd "$WORK"
for t in N40_00_E040_00 N40_00_E041_00 N41_00_E040_00 N41_00_E041_00; do
  n=Copernicus_DSM_COG_10_${t}_DEM
  [ -s dem/$t.tif ] || curl -sSL -o dem/$t.tif https://copernicus-dem-30m.s3.amazonaws.com/$n/$n.tif
done
[ -s wc/wc.tif ] || curl -sSL -o wc/wc.tif https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N39E039_Map.tif
python3 "$T/dem.py" dem heights.bin
python3 "$T/landuse.py" wc/wc.tif heights.bin landuse.bin
AWS_CA_BUNDLE=${AWS_CA_BUNDLE:-/root/.ccr/ca-bundle.crt} python3 "$T/overture.py" ov
python3 "$T/build_world.py" ov . "$DATA"
python3 "$T/landuse.py" wc/wc.tif heights.bin landuse.bin osm_landuse.bin
python3 "$T/finalize.py" . "$DATA"
