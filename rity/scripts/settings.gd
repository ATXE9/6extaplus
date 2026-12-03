extends Node
## Kullanıcı ayarları: grafik kalitesi ve bakış hassasiyeti.

signal changed

const PATH := "user://ayarlar.cfg"
enum Quality { LOW, MEDIUM, HIGH }

var quality: int = Quality.MEDIUM
var look_sensitivity := 1.0
var last_position := Vector3.INF
var last_yaw := 0.0

func _ready() -> void:
	var cfg := ConfigFile.new()
	if cfg.load(PATH) == OK:
		quality = cfg.get_value("grafik", "kalite", quality)
		look_sensitivity = cfg.get_value("kontrol", "hassasiyet", look_sensitivity)
		last_position = cfg.get_value("oyun", "konum", Vector3.INF)
		last_yaw = cfg.get_value("oyun", "yon", 0.0)

func save() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("grafik", "kalite", quality)
	cfg.set_value("kontrol", "hassasiyet", look_sensitivity)
	cfg.set_value("oyun", "konum", last_position)
	cfg.set_value("oyun", "yon", last_yaw)
	cfg.save(PATH)

func set_quality(q: int) -> void:
	quality = q
	save()
	changed.emit()

## Kaliteye göre değerler
func terrain_grid() -> int:
	return [64, 96, 128][quality]

func terrain_base_cell() -> float:
	return [6.0, 4.0, 3.0][quality]

func detail_radius() -> float:
	return [1100.0, 1700.0, 2300.0][quality]

func tree_radius() -> float:
	return [700.0, 1000.0, 1400.0][quality]

func tree_near_radius() -> float:
	return [300.0, 420.0, 600.0][quality]

func tree_spacing() -> float:
	return [15.0, 12.0, 10.0][quality]

func grass_count() -> int:
	return [0, 9000, 18000][quality]

func shadow_distance() -> float:
	return [0.0, 70.0, 130.0][quality]

func render_scale() -> float:
	return [0.75, 0.9, 1.0][quality]
