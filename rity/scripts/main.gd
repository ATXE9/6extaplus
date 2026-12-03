extends Node3D
## Rity ana sahnesi: gökyüzü, ışık, arazi, deniz, çimen, parçalar, oyuncu ve arayüz.

var env: Environment
var sun: DirectionalLight3D
var terrain: Node3D
var sea: MeshInstance3D
var grass: MultiMeshInstance3D
var chunks: Node3D
var player: Node3D
var hud: CanvasLayer
var labels := {}  # yer adı anahtarı -> Label3D
var mats := {}
var playing := false
var _label_timer := 0.0
var _save_timer := 0.0
var _title_t := 0.0

func _ready() -> void:
	RenderingServer.global_shader_parameter_set("heightmap", World.height_tex)
	RenderingServer.global_shader_parameter_set("landmap", World.class_tex)
	RenderingServer.global_shader_parameter_set("map_info", Vector4(World.w, World.h, World.cell, 0.0))
	_make_materials()
	_make_environment()
	terrain = preload("res://scripts/terrain.gd").new()
	add_child(terrain)
	terrain.setup(mats.terrain)
	_make_sea()
	chunks = preload("res://scripts/chunks.gd").new()
	add_child(chunks)
	chunks.setup(mats)
	player = preload("res://scenes/player.tscn").instantiate()
	player.chunks = chunks
	add_child(player)
	hud = preload("res://scripts/hud.gd").new()
	hud.player = player
	add_child(hud)
	hud.teleport_requested.connect(func(x, z): player.teleport(x, z))
	hud.quality_changed.connect(_apply_quality)
	hud.start_requested.connect(_start)
	_apply_quality()
	var start := World.lonlat_to_world(40.5177, 41.0255)
	for p in World.places:
		if p.n == "Rize" and p.t == "city":
			start = Vector2(p.x, p.z)
	player.teleport(start.x, start.y)
	player.yaw = deg_to_rad(160.0)
	_debug_args()

## Test için: --pos=lon,lat --yaw=derece --pitch=derece --shot=dosya.png --wait=kare
var _shot_path := ""
var _shot_wait := 0
var _click_at := Vector2.INF

func _debug_args() -> void:
	var a := {}
	for s in OS.get_cmdline_user_args():
		var kv := s.trim_prefix("--").split("=", true, 1)
		a[kv[0]] = kv[1] if kv.size() > 1 else ""
	if a.has("quality"):
		Settings.quality = int(a.quality)
		_apply_quality()
	if a.has("pos"):
		var ll: PackedStringArray = a.pos.split(",")
		var w := World.lonlat_to_world(float(ll[0]), float(ll[1]))
		player.teleport(w.x, w.y)
	if a.has("play"):
		hud.title_panel.visible = false
		playing = true
	if a.has("yaw"):
		player.yaw = deg_to_rad(-float(a.yaw))
	if a.has("pitch"):
		player.pitch = deg_to_rad(float(a.pitch))
	if a.has("up"):
		player.position.y += float(a.up)
		player.set_physics_process(false)
	if a.has("map"):
		hud.open_map()
	if a.has("title"):
		hud.title_panel.visible = true
		playing = false
	if a.has("settings"):
		hud.open_settings()
	if a.has("click"):
		var xy: PackedStringArray = a.click.split(",")
		_click_at = Vector2(float(xy[0]), float(xy[1]))
	if a.has("shot"):
		_shot_path = a.shot
		_shot_wait = int(a.get("wait", "240"))

func _debug_shot() -> void:
	if _shot_path == "":
		return
	_shot_wait -= 1
	if _click_at != Vector2.INF and _shot_wait == 30:
		for pressed in [true, false]:
			var ev := InputEventMouseButton.new()
			ev.button_index = MOUSE_BUTTON_LEFT
			ev.pressed = pressed
			ev.position = _click_at
			ev.global_position = _click_at
			Input.parse_input_event(ev)
	if _shot_wait == 0:
		get_viewport().get_texture().get_image().save_png(_shot_path)
		print("SHOT ", _shot_path, " fps=", Engine.get_frames_per_second())
		get_tree().quit()

func _start(resume: bool) -> void:
	playing = true
	if resume and Settings.last_position != Vector3.INF:
		player.teleport(Settings.last_position.x, Settings.last_position.z)
		player.yaw = Settings.last_yaw
	player.pitch = -0.05

func _noise(freq: float, normal: bool, seed: int) -> NoiseTexture2D:
	var n := FastNoiseLite.new()
	n.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	n.frequency = freq
	n.seed = seed
	n.fractal_octaves = 4
	var t := NoiseTexture2D.new()
	t.width = 512
	t.height = 512
	t.seamless = true
	t.noise = n
	t.generate_mipmaps = true
	if normal:
		t.as_normal_map = true
		t.bump_strength = 6.0
	return t

func _make_materials() -> void:
	var noise := _noise(0.01, false, 1)
	var detail := _noise(0.03, true, 2)
	var waves := _noise(0.02, true, 3)
	var defs := {"terrain": "terrain", "sea": "sea", "river": "river", "road": "road", "building": "building", "tree": "tree", "grass": "grass"}
	for k in defs:
		var m := ShaderMaterial.new()
		m.shader = load("res://shaders/%s.gdshader" % defs[k])
		m.set_shader_parameter("noise_tex", noise)
		m.set_shader_parameter("detail_normal", detail)
		m.set_shader_parameter("wave_normal", waves)
		mats[k] = m
	mats.sea.render_priority = 1

func _make_environment() -> void:
	env = Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	sm.sky_top_color = Color(0.2, 0.4, 0.72)
	sm.sky_horizon_color = Color(0.66, 0.75, 0.84)
	sm.ground_horizon_color = Color(0.66, 0.75, 0.84)
	sm.ground_bottom_color = Color(0.25, 0.3, 0.35)
	sm.sky_curve = 0.12
	sm.sun_angle_max = 20.0
	sky.sky_material = sm
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_energy = 0.8
	env.ambient_light_sky_contribution = 0.55
	env.ambient_light_color = Color(0.55, 0.6, 0.5)
	env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure = 1.05
	env.fog_enabled = true
	env.fog_light_color = Color(0.64, 0.73, 0.82)
	env.fog_density = 0.0002
	env.fog_aerial_perspective = 0.7
	env.fog_sky_affect = 0.35
	env.fog_height = 120.0
	env.fog_height_density = 0.0
	env.glow_enabled = true
	env.glow_intensity = 0.35
	env.glow_bloom = 0.04
	env.adjustment_enabled = true
	env.adjustment_saturation = 1.2
	env.adjustment_contrast = 1.04
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	sun = DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-40.0, -145.0, 0.0)
	sun.light_color = Color(1.0, 0.95, 0.86)
	sun.light_energy = 1.6
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sun.shadow_blur = 1.0
	add_child(sun)

func _make_sea() -> void:
	sea = MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(30000, 30000)
	pm.subdivide_width = 8
	pm.subdivide_depth = 8
	sea.mesh = pm
	sea.material_override = mats.sea
	sea.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(sea)

func _make_grass() -> void:
	if grass:
		grass.queue_free()
		grass = null
	var count := Settings.grass_count()
	if count <= 0:
		return
	var buf := MeshBuf.new()
	var rng := RandomNumberGenerator.new()
	rng.seed = 5
	for b in 9:
		var a := rng.randf() * TAU
		var off := Vector3(rng.randf_range(-0.3, 0.3), 0, rng.randf_range(-0.3, 0.3))
		var side := Vector3(cos(a), 0, sin(a)) * 0.07
		var lean := Vector3(-sin(a), 0, cos(a)) * rng.randf_range(-0.12, 0.12)
		var hgt := rng.randf_range(0.14, 0.28)
		buf.tri(off - side, off + side, off + lean + Vector3(0, hgt, 0), Vector3.UP, Color.WHITE, Vector2.ZERO, Vector2(0, 0), Vector2(1, 0), Vector2(0.5, 1))
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = buf.commit()
	mm.instance_count = count
	var r := 24.0
	for i in count:
		mm.set_instance_transform(i, Transform3D(Basis(), Vector3(rng.randf_range(-r, r), 0, rng.randf_range(-r, r))))
	grass = MultiMeshInstance3D.new()
	grass.multimesh = mm
	grass.material_override = mats.grass
	grass.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	grass.custom_aabb = AABB(Vector3(-1e5, -1e3, -1e5), Vector3(2e5, 1e4, 2e5))
	add_child(grass)

func _apply_quality() -> void:
	terrain.rebuild()
	chunks.clear_all()
	_make_grass()
	var sd := Settings.shadow_distance()
	sun.shadow_enabled = sd > 0.0
	sun.directional_shadow_max_distance = maxf(sd, 1.0)
	player.cam.far = terrain.extent() * 1.02
	get_viewport().scaling_3d_scale = Settings.render_scale()
	env.glow_enabled = Settings.quality > 0

func _process(delta: float) -> void:
	_debug_shot()
	var p: Vector3 = player.position
	if not playing:
		_title_t += delta
		player.yaw += delta * 0.05
		player.pitch = -0.08
	terrain.update_center(p)
	chunks.center = p
	sea.position = Vector3(snappedf(p.x, 500.0), 0.0, snappedf(p.z, 500.0))
	_label_timer -= delta
	if _label_timer <= 0.0:
		_label_timer = 1.0
		_update_labels(p)
	_save_timer -= delta
	if playing and _save_timer <= 0.0:
		_save_timer = 10.0
		Settings.last_position = p
		Settings.last_yaw = player.yaw
		Settings.save()

const LABEL_RANGE := {"city": 12000.0, "town": 8000.0, "village": 1300.0, "hamlet": 450.0, "peak": 6000.0, "spot": 1000.0, "lake": 2500.0}
const LABEL_RANK := {"city": 0, "town": 1, "peak": 2, "village": 3, "lake": 4, "spot": 5, "hamlet": 6}

func _update_labels(p: Vector3) -> void:
	var keep := {}
	var cand: Array = []
	for pl in World.places:
		var rng: float = LABEL_RANGE.get(pl.t, 1500.0)
		var d := Vector2(pl.x - p.x, pl.z - p.z).length()
		if d <= rng:
			cand.append(pl)
	cand.sort_custom(func(a, b): return LABEL_RANK.get(a.t, 9) < LABEL_RANK.get(b.t, 9))
	var shown: Array[Vector2] = []
	for pl in cand:
		var d := Vector2(pl.x - p.x, pl.z - p.z).length()
		# yakın etiketler üst üste binmesin (uzaktakiler için daha geniş aralık)
		var gap := clampf(d * 0.35, 200.0, 3000.0)
		var pos := Vector2(pl.x, pl.z)
		var crowded := false
		for q in shown:
			if q.distance_to(pos) < gap:
				crowded = true
				break
		if crowded:
			continue
		shown.append(pos)
		var key: String = "%s@%d,%d" % [pl.n, int(pl.x), int(pl.z)]
		keep[key] = true
		if labels.has(key):
			continue
		var l := Label3D.new()
		l.text = pl.n
		if pl.t == "peak" and pl.has("e"):
			l.text = "%s\n%d m" % [pl.n, int(pl.e)]
		l.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		l.fixed_size = true
		l.pixel_size = 0.0011 if pl.t in ["city", "town"] else 0.0008
		l.font_size = 48
		l.outline_size = 12
		l.modulate = Color(1, 0.97, 0.88) if pl.t != "peak" else Color(0.9, 0.95, 1.0)
		var hh := World.height_at(pl.x, pl.z)
		l.position = Vector3(pl.x, hh + (40.0 if pl.t in ["city", "town", "peak"] else 18.0), pl.z)
		add_child(l)
		labels[key] = l
	for k in labels.keys():
		if not keep.has(k):
			labels[k].queue_free()
			labels.erase(k)

func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_CLOSE_REQUEST or what == NOTIFICATION_APPLICATION_PAUSED:
		if playing:
			Settings.last_position = player.position
			Settings.last_yaw = player.yaw
			Settings.save()
