extends Node
## Rize harita verisi: yükseklik haritası, arazi örtüsü, yerler.
## Dünya koordinatı: X doğuya, Z güneye doğru metre; (0,0) haritanın ortası.

var w := 0
var h := 0
var cell := 25.0
var half_w := 0.0
var half_h := 0.0
var lon0 := 0.0
var lat0 := 0.0
var m_per_deg_lon := 1.0
var m_per_deg_lat := 1.0
var heights := PackedByteArray()
var classes := PackedByteArray()
var height_tex: ImageTexture
var class_tex: ImageTexture
var places: Array = []
var map_tex: Texture2D
var loaded := false

enum { MEADOW, FOREST, TEA, FARM, TOWN, ROCK, WATER, SAND, ALPINE, INDUSTRY, SNOW }

func _ready() -> void:
	load_data()

func load_data() -> void:
	var meta: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/world.json"))
	w = int(meta.w)
	h = int(meta.h)
	cell = float(meta.cell)
	lon0 = float(meta.lon0)
	lat0 = float(meta.lat0)
	m_per_deg_lon = float(meta.m_per_deg_lon)
	m_per_deg_lat = float(meta.m_per_deg_lat)
	half_w = w * cell * 0.5
	half_h = h * cell * 0.5
	heights = FileAccess.get_file_as_bytes("res://data/heights.bin")
	classes = FileAccess.get_file_as_bytes("res://data/landuse.bin")
	height_tex = ImageTexture.create_from_image(Image.create_from_data(w, h, false, Image.FORMAT_RG8, heights))
	class_tex = ImageTexture.create_from_image(Image.create_from_data(w, h, false, Image.FORMAT_R8, classes))
	if FileAccess.file_exists("res://data/places.json"):
		places = JSON.parse_string(FileAccess.get_file_as_string("res://data/places.json"))
	map_tex = load("res://data/map.jpg")
	loaded = true

func raw_height(ix: int, iz: int) -> float:
	ix = clampi(ix, 0, w - 1)
	iz = clampi(iz, 0, h - 1)
	var i := (iz * w + ix) * 2
	return (heights[i] | (heights[i + 1] << 8)) * 0.1 - 100.0

## Shader'daki height_at ile birebir aynı (bilinear) yükseklik.
func height_at(x: float, z: float) -> float:
	var fx := (x + half_w) / cell - 0.5
	var fz := (z + half_h) / cell - 0.5
	var ix := floori(fx)
	var iz := floori(fz)
	var tx := fx - ix
	var tz := fz - iz
	var a := lerpf(raw_height(ix, iz), raw_height(ix + 1, iz), tx)
	var b := lerpf(raw_height(ix, iz + 1), raw_height(ix + 1, iz + 1), tx)
	return lerpf(a, b, tz)

func class_at(x: float, z: float) -> int:
	var ix := clampi(int((x + half_w) / cell), 0, w - 1)
	var iz := clampi(int((z + half_h) / cell), 0, h - 1)
	return classes[iz * w + ix]

func normal_at(x: float, z: float) -> Vector3:
	var e := 2.0
	var n := Vector3(height_at(x - e, z) - height_at(x + e, z), 2.0 * e, height_at(x, z - e) - height_at(x, z + e))
	return n.normalized()

func lonlat_to_world(lon: float, lat: float) -> Vector2:
	return Vector2((lon - lon0) * m_per_deg_lon, -(lat - lat0) * m_per_deg_lat)

func world_to_lonlat(x: float, z: float) -> Vector2:
	return Vector2(lon0 + x / m_per_deg_lon, lat0 - z / m_per_deg_lat)

## Haritanın 0..1 UV koordinatı
func world_to_uv(x: float, z: float) -> Vector2:
	return Vector2((x + half_w) / (w * cell), (z + half_h) / (h * cell))

func uv_to_world(uv: Vector2) -> Vector2:
	return Vector2(uv.x * w * cell - half_w, uv.y * h * cell - half_h)

func nearest_place(x: float, z: float, max_dist := 4000.0) -> Dictionary:
	var best := {}
	var bd := max_dist * max_dist
	for p in places:
		if p.t == "peak" or p.t == "spot":
			continue
		var d: float = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z)
		if d < bd:
			bd = d
			best = p
	if not best.is_empty():
		best = best.duplicate()
		best["d"] = sqrt(bd)
	return best

func in_bounds(x: float, z: float, margin := 150.0) -> Vector2:
	return Vector2(clampf(x, -half_w + margin, half_w - margin), clampf(z, -half_h + margin, half_h - margin))
