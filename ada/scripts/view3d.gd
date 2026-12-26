extends CanvasLayer
## "3D Ada": a 3D look at the islands, built only when opened and freed when closed.
## Terrain comes from the same tile grid as the 2D game; trees, buildings and people
## are simple shapes placed from the live game state. People move in real time.

const U := 40.0          # 2D pixels per 3D unit
const STEP := 10         # terrain cells per mesh vertex
const MARK := "user://3d_acik.txt"

var lite := false        # simpler scene after a crash while 3D was open
var vp: SubViewport
var world: Node3D
var cam: Camera3D
var sun: DirectionalLight3D
var env: Environment
var heights := {}        # region idx -> {"h": PackedFloat32Array, "w": int, "off": Vector2, "step": float}
var people := {}         # agent -> Node3D
var target := Vector3.ZERO
var yaw := 0.6
var pitch := 0.75
var dist := 70.0
var auto_spin := true
var island := 0
var touches := {}
var pinch_d := 0.0
var redo_t := 0.0
var dyn: Node3D          # buildings / fields / fires, rebuilt every few seconds
var mats := {}
var spin_btn: Button
var isl_btn: Button

func _ready() -> void:
	layer = 20
	if FileAccess.file_exists(MARK):
		lite = true   # last time the game died with 3D open
	var f := FileAccess.open(MARK, FileAccess.WRITE)
	if f:
		f.store_string("1")
		f.close()
	var bg := ColorRect.new()
	bg.color = Color("#0e1a26")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	var box := SubViewportContainer.new()
	box.set_anchors_preset(Control.PRESET_FULL_RECT)
	box.stretch = true
	box.mouse_filter = Control.MOUSE_FILTER_STOP
	box.gui_input.connect(_input_3d)
	add_child(box)
	vp = SubViewport.new()
	vp.own_world_3d = true
	vp.msaa_3d = Viewport.MSAA_DISABLED
	vp.positional_shadow_atlas_size = 0
	box.add_child(vp)
	world = Node3D.new()
	vp.add_child(world)
	_build_env()
	for r in G.regions:
		_build_terrain(r)
	_build_water()
	if not lite:
		_build_trees()
	_build_volcano()
	dyn = Node3D.new()
	world.add_child(dyn)
	_build_dynamic()
	cam = Camera3D.new()
	cam.fov = 55.0
	cam.far = 900.0
	world.add_child(cam)
	island = maxi(0, G.region_at(G.main.cam.position))
	_focus(island)
	_build_ui()

func _exit_tree() -> void:
	if FileAccess.file_exists(MARK):
		DirAccess.remove_absolute(ProjectSettings.globalize_path(MARK))

# ------------------------------------------------------------------ helpers
func to3(p: Vector2, y := 0.0) -> Vector3:
	return Vector3(p.x / U, y, p.y / U)

func mat(c: Color, emit := false) -> StandardMaterial3D:
	var k := c.to_html() + ("e" if emit else "")
	if mats.has(k):
		return mats[k]
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.shading_mode = BaseMaterial3D.SHADING_MODE_PER_VERTEX
	if emit:
		m.emission_enabled = true
		m.emission = c
		m.emission_energy_multiplier = 1.5
	mats[k] = m
	return m

func height_at(p: Vector2) -> float:
	var ri := G.region_at(p)
	if ri < 0 or not heights.has(ri):
		return 0.0
	var hd: Dictionary = heights[ri]
	var w: int = hd.w
	var q: Vector2 = (p - hd.off) / hd.step
	var x := clampi(int(q.x), 0, w - 2)
	var z := clampi(int(q.y), 0, w - 2)
	var fx := clampf(q.x - x, 0.0, 1.0)
	var fz := clampf(q.y - z, 0.0, 1.0)
	var h: PackedFloat32Array = hd.h
	var a := lerpf(h[z * w + x], h[z * w + x + 1], fx)
	var b := lerpf(h[(z + 1) * w + x], h[(z + 1) * w + x + 1], fx)
	return maxf(lerpf(a, b, fz), 0.0)

# ------------------------------------------------------------------ scene
func _build_env() -> void:
	env = Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.75, 0.8, 0.9)
	env.ambient_light_energy = 0.55
	var we := WorldEnvironment.new()
	we.environment = env
	world.add_child(we)
	sun = DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-50, 35, 0)
	sun.light_energy = 1.0
	sun.shadow_enabled = false
	world.add_child(sun)
	_sky()

func _sky() -> void:
	var h := G.hours
	var night := G.is_night()
	var day_col := Color("#8fd0f5")
	match G.weather:
		"Bulutlu": day_col = Color("#a9bccb")
		"Yağmurlu", "Fırtına": day_col = Color("#7f8c99")
		"Karlı": day_col = Color("#c9d6e3")
	var col := Color("#0d1630") if night else day_col
	if h >= 18.5 and h < 20.5:
		col = day_col.lerp(Color("#f39c6b"), (h - 18.5) / 2.0)
	env.background_color = col
	sun.light_energy = 0.25 if night else 1.0
	sun.light_color = Color(0.6, 0.7, 1.0) if night else Color(1, 0.97, 0.9)

func _tile_h(t: int) -> float:
	match t:
		0: return -2.0
		1: return 0.35
		4: return -0.6
		6: return 1.6
		8: return 3.0
		9: return 1.2
	return 0.9

func _tile_col(t: int, season: int) -> Color:
	var grass: Color = [Color("#7cc456"), Color("#9cc44e"), Color("#a8b04c"), Color("#a9c9a0")][season]
	match t:
		0: return Color("#2f7fc4")
		1: return Color("#ecd9a0")
		3: return grass.darkened(0.22)
		4: return Color("#4aa3ea")
		5: return Color("#d9b886")
		6: return Color("#8a8580")
		7: return Color("#a0703f")
		8: return Color("#8d8f94")
		9: return Color("#ff6a1a")
	return grass

func _build_terrain(r) -> void:
	var w: int = int(r.n / STEP) + 1
	var step: float = r.cell * STEP
	var tiles := PackedInt32Array()
	tiles.resize(w * w)
	var h := PackedFloat32Array()
	h.resize(w * w)
	for z in w:
		for x in w:
			var gx := mini(x * STEP, r.n - 1)
			var gz := mini(z * STEP, r.n - 1)
			var t: int = r.terrain[gz * r.n + gx]
			tiles[z * w + x] = t
			h[z * w + x] = _tile_h(t)
	# mountains rise with distance from their edge
	var dist := PackedInt32Array()
	dist.resize(w * w)
	for i in w * w:
		dist[i] = 0 if tiles[i] != 8 else 999
	for pass_i in 2:
		var zr := range(w) if pass_i == 0 else range(w - 1, -1, -1)
		for z in zr:
			var xr := range(w) if pass_i == 0 else range(w - 1, -1, -1)
			for x in xr:
				var i: int = z * w + x
				if dist[i] == 0:
					continue
				var dz := -1 if pass_i == 0 else 1
				var best: int = dist[i]
				if x - dz >= 0 and x - dz < w: best = mini(best, dist[i - dz] + 1)
				if z - dz >= 0 and z - dz < w: best = mini(best, dist[i - dz * w] + 1)
				dist[i] = best
	for i in w * w:
		if tiles[i] == 8:
			h[i] = 2.5 + minf(dist[i], 10) * 0.9
	# soften
	for it in 2:
		var h2 := h.duplicate()
		for z in range(1, w - 1):
			for x in range(1, w - 1):
				var i := z * w + x
				h2[i] = (h[i] * 4.0 + h[i - 1] + h[i + 1] + h[i - w] + h[i + w]) / 8.0
		h = h2
	heights[r.idx] = {"h": h, "w": w, "off": r.off, "step": step}
	var season := G.season()
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for z in w - 1:
		for x in w - 1:
			var ids := [z * w + x, z * w + x + 1, (z + 1) * w + x, (z + 1) * w + x + 1]
			var all_sea := true
			for i in ids:
				if tiles[i] != 0: all_sea = false
			if all_sea:
				continue   # the water plane covers the open sea
			var pts := []
			var cols := []
			for k in 4:
				var i: int = ids[k]
				var px: float = (r.off.x + (x + (k % 2)) * step) / U
				var pz: float = (r.off.y + (z + int(k / 2)) * step) / U
				pts.append(Vector3(px, h[i], pz))
				var c := _tile_col(tiles[i], season)
				if tiles[i] == 8 and h[i] > 14.0 and (season == 3 or G.snow > 0.3 or h[i] > 20.0):
					c = Color("#f4f7fb")
				elif G.snow > 0.3 and tiles[i] in [1, 2, 3, 5, 6]:
					c = c.lerp(Color("#eef3f8"), clampf(G.snow, 0.0, 0.85))
				cols.append(c)
			for tri in [[0, 1, 2], [1, 3, 2]]:
				for k in tri:
					st.set_color(cols[k])
					st.add_vertex(pts[k])
	st.generate_normals()
	var m := StandardMaterial3D.new()
	m.vertex_color_use_as_albedo = true
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.shading_mode = BaseMaterial3D.SHADING_MODE_PER_VERTEX
	var mi := MeshInstance3D.new()
	mi.mesh = st.commit()
	mi.material_override = m
	world.add_child(mi)

func _build_water() -> void:
	var pm := PlaneMesh.new()
	pm.size = Vector2(3000, 3000)
	var mi := MeshInstance3D.new()
	mi.mesh = pm
	mi.position = Vector3(40, -0.15, 90)
	var m := mat(Color("#3a8fd6"))
	mi.material_override = m
	world.add_child(mi)

func _tree_mesh(kind: String) -> ArrayMesh:
	var am := ArrayMesh.new()
	var trunk := CylinderMesh.new()
	trunk.top_radius = 0.12
	trunk.bottom_radius = 0.16
	trunk.height = 1.0
	trunk.radial_segments = 6
	trunk.rings = 1
	var tm := Transform3D(Basis(), Vector3(0, 0.5, 0))
	_add(am, trunk, tm, mat(Color("#7a5230")))
	var season := G.season()
	var leaf: Color = [Color("#4f9e3a"), Color("#5d9a35"), Color("#d08a2e"), Color("#7fa08a")][season]
	match kind:
		"pine":
			var c := CylinderMesh.new()
			c.top_radius = 0.0
			c.bottom_radius = 0.9
			c.height = 2.4
			c.radial_segments = 7
			c.rings = 1
			_add(am, c, Transform3D(Basis(), Vector3(0, 2.0, 0)), mat(Color("#2f7a45") if season != 3 else Color("#5f8f74")))
		"palm":
			var s := SphereMesh.new()
			s.radius = 0.8
			s.height = 0.7
			s.radial_segments = 8
			s.rings = 3
			trunk.height = 2.2
			_add(am, s, Transform3D(Basis(), Vector3(0, 2.3, 0)), mat(Color("#4caf50")))
		"deadtree":
			pass
		"bush":
			var b := SphereMesh.new()
			b.radius = 0.45
			b.height = 0.7
			b.radial_segments = 7
			b.rings = 3
			am = ArrayMesh.new()
			_add(am, b, Transform3D(Basis(), Vector3(0, 0.3, 0)), mat(leaf.darkened(0.1)))
		"rock":
			var rk := SphereMesh.new()
			rk.radius = 0.55
			rk.height = 0.8
			rk.radial_segments = 6
			rk.rings = 3
			am = ArrayMesh.new()
			_add(am, rk, Transform3D(Basis(), Vector3(0, 0.25, 0)), mat(Color("#8e8e8e")))
		_:
			var s2 := SphereMesh.new()
			s2.radius = 0.85
			s2.height = 1.5
			s2.radial_segments = 8
			s2.rings = 4
			_add(am, s2, Transform3D(Basis(), Vector3(0, 1.6, 0)), mat(leaf if kind != "fruit" else leaf.lerp(Color("#d94a3a"), 0.15)))
	return am

func _add(am: ArrayMesh, prim: PrimitiveMesh, t: Transform3D, m: Material) -> void:
	var arr := prim.get_mesh_arrays()
	var v: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]
	var nn: PackedVector3Array = arr[Mesh.ARRAY_NORMAL]
	for i in v.size():
		v[i] = t * v[i]
		nn[i] = t.basis * nn[i]
	arr[Mesh.ARRAY_VERTEX] = v
	arr[Mesh.ARRAY_NORMAL] = nn
	am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	am.surface_set_material(am.get_surface_count() - 1, m)

func _build_trees() -> void:
	var groups := {}
	for r in G.resources:
		if not is_instance_valid(r) or not r.visible or r.amount <= 0:
			continue
		var k: String = r.kind
		if k == "tree" or k == "log":
			k = "tree"
		elif k in ["rock", "obsidian"]:
			k = "rock"
		elif k == "reed":
			continue
		if not groups.has(k): groups[k] = []
		groups[k].append(r.position)
	for k in groups:
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.mesh = _tree_mesh(k)
		mm.instance_count = groups[k].size()
		for i in groups[k].size():
			var p: Vector2 = groups[k][i]
			var s := 0.8 + fmod(absf(p.x * 0.37 + p.y * 0.11), 0.5)
			var b := Basis(Vector3.UP, fmod(p.x, 6.28)).scaled(Vector3.ONE * s)
			mm.set_instance_transform(i, Transform3D(b, to3(p, height_at(p))))
		var mmi := MultiMeshInstance3D.new()
		mmi.multimesh = mm
		world.add_child(mmi)

func _build_volcano() -> void:
	var v = G.main.volcano
	if v == null or not is_instance_valid(v):
		return
	var c := CylinderMesh.new()
	c.top_radius = 2.2
	c.bottom_radius = 11.0
	c.height = 13.0
	c.radial_segments = 16
	c.rings = 2
	var mi := MeshInstance3D.new()
	mi.mesh = c
	mi.material_override = mat(Color("#5d4a42"))
	mi.position = to3(v.position, 6.5)
	world.add_child(mi)
	var lava := CylinderMesh.new()
	lava.top_radius = 2.0
	lava.bottom_radius = 2.0
	lava.height = 0.3
	lava.radial_segments = 12
	var li := MeshInstance3D.new()
	li.mesh = lava
	li.material_override = mat(Color("#ff5a1a"), true)
	li.position = to3(v.position, 13.05)
	world.add_child(li)

func _box(parent: Node3D, size: Vector3, pos: Vector3, c: Color, emit := false) -> MeshInstance3D:
	var b := BoxMesh.new()
	b.size = size
	var mi := MeshInstance3D.new()
	mi.mesh = b
	mi.material_override = mat(c, emit)
	mi.position = pos + Vector3(0, size.y / 2, 0)
	parent.add_child(mi)
	return mi

func _roof(parent: Node3D, w: float, d: float, h: float, pos: Vector3, c: Color) -> void:
	var p := PrismMesh.new()
	p.size = Vector3(w, h, d)
	var mi := MeshInstance3D.new()
	mi.mesh = p
	mi.material_override = mat(c)
	mi.position = pos + Vector3(0, h / 2, 0)
	parent.add_child(mi)

## Buildings, fields and fires: rebuilt every few seconds so they follow the game.
func _build_dynamic() -> void:
	for c in dyn.get_children():
		c.queue_free()
	for s in G.structures:
		if not is_instance_valid(s):
			continue
		var p: Vector2 = s.position
		var base := to3(p, height_at(p))
		var dark := Color(1, 1, 1).lerp(Color(0.45, 0.4, 0.37), clampf(1.0 - s.bhp, 0.0, 1.0))
		match s.kind:
			"house":
				if s.progress < 0.35:
					_box(dyn, Vector3(1.6, 0.4, 1.0), base, Color("#8c5a33"))
				else:
					_box(dyn, Vector3(1.8, 1.1, 1.2), base, Color("#c98d55") * dark)
					if s.progress >= 0.7:
						_roof(dyn, 2.1, 1.4, 0.9, base + Vector3(0, 1.1, 0), s.roof * dark)
			"field":
				_box(dyn, Vector3(3.0, 0.12, 1.5), base, Color("#7b5a3a"))
				var g := Color("#e8c547") if s.progress >= 1.0 else Color("#6abf4b").lerp(Color("#c9c24a"), clampf(s.progress, 0.0, 1.0))
				if s.progress > 0.05:
					_box(dyn, Vector3(2.8, 0.15 + 0.45 * s.progress, 1.3), base + Vector3(0, 0.12, 0), g)
			"fire":
				if s.fuel > 0:
					_box(dyn, Vector3(0.5, 0.6, 0.5), base, Color("#ff8a1a"), true)
			"grave":
				_box(dyn, Vector3(0.4, 0.6, 0.15), base, Color("#9e9e9e"))
			"snowman":
				var sm := SphereMesh.new()
				sm.radius = 0.4
				sm.height = 0.8
				var mi := MeshInstance3D.new()
				mi.mesh = sm
				mi.material_override = mat(Color.WHITE)
				mi.position = base + Vector3(0, 0.4, 0)
				dyn.add_child(mi)
			"city":
				_city(s, base, dark)
		if s.fire > 0.0:
			_box(dyn, Vector3(1.2, 1.0 + s.fire * 1.6, 1.2), base + Vector3(0, 1.2, 0), Color("#ff6d00"), true)

func _city(s, base: Vector3, dark: Color) -> void:
	if s.progress < 0.4:
		_box(dyn, Vector3(2.0, 0.6 + s.progress * 2.0, 1.4), base, Color("#a07040"))
		return
	match s.note:
		"belediye":
			_box(dyn, Vector3(3.2, 1.7, 1.8), base, Color("#ece4d4") * dark)
			_roof(dyn, 3.6, 2.0, 1.0, base + Vector3(0, 1.7, 0), Color("#b85c48") * dark)
			_box(dyn, Vector3(0.06, 1.2, 0.06), base + Vector3(0, 2.7, 0), Color("#333333"))
			_box(dyn, Vector3(0.6, 0.35, 0.04), base + Vector3(0.32, 3.5, 0), Color("#e74c3c"))
		"hastane":
			_box(dyn, Vector3(3.0, 1.9, 1.7), base, Color("#f5f7fa") * dark)
			_box(dyn, Vector3(0.7, 0.2, 0.2), base + Vector3(0, 2.0, 0.86), Color("#e53935"), true)
			_box(dyn, Vector3(0.2, 0.7, 0.2), base + Vector3(0, 1.75, 0.86), Color("#e53935"), true)
		"kule":
			_box(dyn, Vector3(1.0, 3.6, 1.0), base, Color("#cbbfa8") * dark)
			_roof(dyn, 1.3, 1.3, 1.0, base + Vector3(0, 3.6, 0), Color("#3e6b8a"))
		"cesme":
			_box(dyn, Vector3(2.0, 0.3, 2.0), base, Color("#b0a593"))
			_box(dyn, Vector3(1.6, 0.05, 1.6), base + Vector3(0, 0.3, 0), Color("#59b2f0"))
			_box(dyn, Vector3(0.25, 1.0, 0.25), base, Color("#b0a593"))
		"lamba":
			_box(dyn, Vector3(0.12, 2.0, 0.12), base, Color("#37474f"))
			_box(dyn, Vector3(0.4, 0.35, 0.4), base + Vector3(0, 2.0, 0), Color("#ffe08a"), G.is_night())
		"firin":
			_box(dyn, Vector3(2.2, 1.4, 1.5), base, Color("#c9643f") * dark)
			_roof(dyn, 2.5, 1.7, 0.8, base + Vector3(0, 1.4, 0), Color("#5d4037"))
			_box(dyn, Vector3(0.3, 0.9, 0.3), base + Vector3(0.6, 1.5, 0), Color("#8d6e63"))
		"pazar":
			_box(dyn, Vector3(2.2, 0.6, 1.0), base, Color("#8c5a33"))
			_box(dyn, Vector3(2.4, 0.1, 1.3), base + Vector3(0, 1.5, 0), Color("#3b82f6"))
			for x in [-1.0, 1.0]:
				_box(dyn, Vector3(0.1, 1.5, 0.1), base + Vector3(x, 0, 0.5), Color("#8c5a33"))
		"dukkan":
			var wall := Color.from_hsv(fmod(s.position.x * 0.013, 1.0), 0.35, 0.92)
			_box(dyn, Vector3(2.2, 1.5, 1.5), base, wall * dark)
			_box(dyn, Vector3(2.3, 0.15, 0.6), base + Vector3(0, 1.1, 0.9), Color("#e74c3c"))
		"liman", "iskele":
			var arr: Array = G.nearest_arrival(s.position)
			var dv := Vector2(arr[2], arr[3])
			var pier := _box(dyn, Vector3(0.9, 0.2, 3.5), Vector3.ZERO, Color("#b07a45"))
			pier.position = to3(s.position + dv * 70.0, 0.1)
			pier.rotation.y = atan2(dv.x, dv.y)
			var boat := _box(dyn, Vector3(1.1, 0.6, 2.6), Vector3.ZERO, Color("#eceff1"))
			boat.position = to3(s.position + dv * 110.0 + Vector2(-dv.y, dv.x) * 40.0, 0.0)
			boat.rotation.y = atan2(dv.x, dv.y)
			if s.note == "liman":
				_box(dyn, Vector3(1.5, 1.2, 1.2), base, Color("#d7ccc8"))
				_roof(dyn, 1.8, 1.4, 0.7, base + Vector3(0, 1.2, 0), Color("#1565c0"))
		_:
			_box(dyn, Vector3(2.0, 1.4, 1.4), base, Color("#cccccc") * dark)

# ------------------------------------------------------------------ people
func _person(a) -> Node3D:
	var n := Node3D.new()
	var body := CapsuleMesh.new()
	body.radius = 0.22
	body.height = 0.9
	body.radial_segments = 8
	body.rings = 2
	var b := MeshInstance3D.new()
	b.mesh = body
	b.material_override = mat(a.shirt)
	b.position = Vector3(0, 0.55, 0)
	n.add_child(b)
	var head := SphereMesh.new()
	head.radius = 0.2
	head.height = 0.4
	head.radial_segments = 8
	head.rings = 4
	var hm := MeshInstance3D.new()
	hm.mesh = head
	hm.material_override = mat(a.skin)
	hm.position = Vector3(0, 1.2, 0)
	n.add_child(hm)
	var hair := SphereMesh.new()
	hair.radius = 0.21
	hair.height = 0.25
	hair.radial_segments = 8
	hair.rings = 3
	var hh := MeshInstance3D.new()
	hh.mesh = hair
	hh.material_override = mat(a.hair)
	hh.position = Vector3(0, 1.33, 0)
	n.add_child(hh)
	if not lite:
		var l := Label3D.new()
		l.text = a.nick
		l.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		l.font_size = 40
		l.pixel_size = 0.03
		l.outline_size = 10
		l.position = Vector3(0, 1.85, 0)
		l.no_depth_test = true
		if a.team != 0:
			l.modulate = Agent.TEAM_COL[a.team].lerp(Color.WHITE, 0.35)
		n.add_child(l)
	world.add_child(n)
	return n

func _update_people() -> void:
	for a in people.keys():
		if not is_instance_valid(a) or not G.agents.has(a):
			if is_instance_valid(people[a]): people[a].queue_free()
			people.erase(a)
	for a in G.agents:
		if not people.has(a):
			people[a] = _person(a)
		var n: Node3D = people[a]
		n.visible = a.visible and a.landed
		if not n.visible:
			continue
		var p: Vector2 = a.position
		var y := height_at(p)
		if a.mode == "swim" or G.is_water(p):
			y = -0.6
		var bob := absf(sin(a.walk_phase * 0.5)) * 0.08 if a.moving else 0.0
		n.position = to3(p, y + bob)
		if a.moving:
			n.rotation.y = -0.0 if a.facing > 0 else PI
		if a.mode == "sleep":
			n.rotation.z = PI / 2.0
			n.position.y += 0.2
		else:
			n.rotation.z = 0.0

# ------------------------------------------------------------------ camera & input
func _focus(i: int) -> void:
	island = i
	var c: Vector2 = G.island_center(i)
	target = to3(c, 2.0)
	dist = 95.0 if i == 0 else 70.0

func _process(delta: float) -> void:
	if auto_spin and touches.is_empty():
		yaw += delta * 0.12
	var off := Vector3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)) * dist
	cam.position = target + off
	cam.look_at(target, Vector3.UP)
	_update_people()
	redo_t -= delta
	if redo_t <= 0.0:
		redo_t = 3.0
		_build_dynamic()
		_sky()

func _input_3d(e: InputEvent) -> void:
	if e is InputEventScreenTouch:
		if e.pressed:
			touches[e.index] = e.position
		else:
			touches.erase(e.index)
		pinch_d = 0.0
		auto_spin = false
		_spin_text()
	elif e is InputEventScreenDrag:
		touches[e.index] = e.position
		if touches.size() >= 2:
			var k := touches.keys()
			var d: float = (touches[k[0]] as Vector2).distance_to(touches[k[1]])
			if pinch_d > 0.0:
				dist = clampf(dist * pinch_d / maxf(d, 1.0), 12.0, 220.0)
			pinch_d = d
		else:
			yaw -= e.relative.x * 0.008
			pitch = clampf(pitch + e.relative.y * 0.006, 0.18, 1.45)
	elif e is InputEventMouseMotion and (e.button_mask & MOUSE_BUTTON_MASK_LEFT) and touches.is_empty():
		yaw -= e.relative.x * 0.008
		pitch = clampf(pitch + e.relative.y * 0.006, 0.18, 1.45)
		auto_spin = false
		_spin_text()
	elif e is InputEventMouseButton and e.pressed:
		if e.button_index == MOUSE_BUTTON_WHEEL_UP:
			dist = maxf(12.0, dist * 0.9)
		elif e.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			dist = minf(220.0, dist * 1.1)

func _build_ui() -> void:
	var ui = G.main.ui
	var top := HBoxContainer.new()
	top.set_anchors_preset(Control.PRESET_TOP_WIDE)
	top.offset_left = 16
	top.offset_right = -16
	top.offset_top = 16
	top.add_theme_constant_override("separation", 10)
	add_child(top)
	var t: Label = ui._lbl("3D Ada", 30, Color("#ffd54a"))
	t.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	top.add_child(t)
	isl_btn = ui._btn("", func():
		_focus(1 - island)
		_isl_text())
	top.add_child(isl_btn)
	top.add_child(ui._btn("  X  ", close))
	_isl_text()
	var bottom := HBoxContainer.new()
	bottom.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	bottom.offset_left = 16
	bottom.offset_right = -16
	bottom.offset_top = -86
	bottom.offset_bottom = -16
	bottom.add_theme_constant_override("separation", 10)
	bottom.alignment = BoxContainer.ALIGNMENT_CENTER
	add_child(bottom)
	bottom.add_child(ui._btn("  +  ", func(): dist = maxf(12.0, dist * 0.75)))
	bottom.add_child(ui._btn("  −  ", func(): dist = minf(220.0, dist * 1.33)))
	spin_btn = ui._btn("", func():
		auto_spin = not auto_spin
		_spin_text())
	bottom.add_child(spin_btn)
	_spin_text()
	var hint: Label = ui._lbl("Döndürmek için kaydır, yakınlaştırmak için iki parmak" + (" · sade mod" if lite else ""), 18, Color(1, 1, 1, 0.75))
	hint.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	hint.offset_top = -120
	hint.offset_bottom = -92
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	add_child(hint)

func _isl_text() -> void:
	isl_btn.text = "Volkan Adası'na bak" if island == 0 else "Ana Ada'ya bak"

func _spin_text() -> void:
	if spin_btn:
		spin_btn.text = "Dönmeyi durdur" if auto_spin else "Otomatik dön"

func close() -> void:
	G.main.close_3d()
