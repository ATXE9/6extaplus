extends Node3D
## Oyuncunun çevresindeki 1 km'lik parçaları (yollar, dereler, binalar, ağaçlar) arka planda yükler.

var data := PackedByteArray()
var ncx := 0
var ncz := 0
var csize := 1000.0
var ox := 0.0
var oz := 0.0
var has_data := false

var road_mat: ShaderMaterial
var river_mat: ShaderMaterial
var building_mat: ShaderMaterial
var tree_mat: ShaderMaterial
var tree_meshes: Array[Mesh] = []

var detail := {}      # Vector2i -> Node3D
var trees := {}       # Vector2i -> Node3D
var footprints := {}  # Vector2i -> Array[PackedVector2Array]
var pending := {}     # "d"/"t" + key -> true
var queue: Array = []
var busy := false
var _timer := 0.0
var center := Vector3.ZERO
var _task := -1
var _quitting := false

func _exit_tree() -> void:
	_quitting = true
	if _task >= 0:
		WorkerThreadPool.wait_for_task_completion(_task)
		_task = -1

func setup(mats: Dictionary) -> void:
	road_mat = mats.road
	river_mat = mats.river
	building_mat = mats.building
	tree_mat = mats.tree
	tree_meshes = TreeMeshes.build_all()
	ox = -World.half_w
	oz = -World.half_h
	ncx = ceili(World.w * World.cell / csize)
	ncz = ceili(World.h * World.cell / csize)
	if FileAccess.file_exists("res://data/chunks.bin"):
		data = FileAccess.get_file_as_bytes("res://data/chunks.bin")
		var sp := StreamPeerBuffer.new()
		sp.data_array = data.slice(0, 24)
		var magic := sp.get_data(4)[1] as PackedByteArray
		if magic.get_string_from_ascii() == "RITY":
			sp.get_u32()
			ncx = sp.get_u16()
			ncz = sp.get_u16()
			csize = sp.get_float()
			ox = sp.get_float()
			oz = sp.get_float()
			has_data = true

func clear_all() -> void:
	for n in detail.values():
		n.queue_free()
	for n in trees.values():
		n.queue_free()
	detail.clear()
	trees.clear()
	footprints.clear()
	queue.clear()

func chunk_of(p: Vector3) -> Vector2i:
	return Vector2i(floori((p.x - ox) / csize), floori((p.z - oz) / csize))

func _chunk_center(k: Vector2i) -> Vector2:
	return Vector2(ox + (k.x + 0.5) * csize, oz + (k.y + 0.5) * csize)

func _process(delta: float) -> void:
	_timer -= delta
	if _timer <= 0.0:
		_timer = 0.4
		_refresh()
	if not busy and not queue.is_empty():
		var job: Array = queue.pop_front()
		busy = true
		pending[job[0] + str(job[1])] = true
		_task = WorkerThreadPool.add_task(_run_job.bind(job[0], job[1]))

func _refresh() -> void:
	var c := Vector2(center.x, center.z)
	var rd := Settings.detail_radius()
	var rt := Settings.tree_radius()
	var k0 := chunk_of(center)
	var span := int(ceil(rd / csize)) + 1
	var want_d := {}
	var want_t := {}
	for dz in range(-span, span + 1):
		for dx in range(-span, span + 1):
			var k := k0 + Vector2i(dx, dz)
			if k.x < 0 or k.y < 0 or k.x >= ncx or k.y >= ncz:
				continue
			var d := _chunk_center(k).distance_to(c) - csize * 0.7
			if d < rd:
				want_d[k] = d
			if d < rt:
				want_t[k] = d
	for k in detail.keys():
		if not want_d.has(k) and not pending.has("d%s" % k):
			detail[k].queue_free()
			detail.erase(k)
			footprints.erase(k)
	for k in trees.keys():
		if not want_t.has(k) and not pending.has("t%s" % k):
			trees[k].queue_free()
			trees.erase(k)
	var jobs: Array = []
	for k in want_d:
		if has_data and not detail.has(k) and not pending.has("d%s" % k):
			jobs.append([want_d[k], "d", k])
	for k in want_t:
		if not trees.has(k) and not pending.has("t%s" % k):
			jobs.append([want_t[k] + 100.0, "t", k])
	jobs.sort_custom(func(a, b): return a[0] < b[0])
	queue.clear()
	for j in jobs:
		queue.append([j[1], j[2]])

func _run_job(kind: String, k: Vector2i) -> void:
	var node: Node3D
	var fp: Array = []
	if kind == "d":
		node = _build_detail(k, fp)
	else:
		node = _build_trees(k)
	_finish.call_deferred(kind, k, node, fp)

func _finish(kind: String, k: Vector2i, node: Node3D, fp: Array) -> void:
	if _task >= 0:
		WorkerThreadPool.wait_for_task_completion(_task)
		_task = -1
	busy = false
	pending.erase(kind + str(k))
	if kind == "d":
		if detail.has(k):
			detail[k].queue_free()
		detail[k] = node
		footprints[k] = fp
	else:
		if trees.has(k):
			trees[k].queue_free()
		trees[k] = node
	add_child(node)

# ---------------------------------------------------------------- veri okuma

func _chunk_reader(k: Vector2i) -> StreamPeerBuffer:
	var i := k.y * ncx + k.x
	var hdr := StreamPeerBuffer.new()
	hdr.data_array = data.slice(24 + i * 8, 24 + i * 8 + 8)
	var off := hdr.get_u32()
	var ln := hdr.get_u32()
	if ln == 0:
		return null
	var sp := StreamPeerBuffer.new()
	sp.data_array = data.slice(off, off + ln)
	return sp

func _read_pts(sp: StreamPeerBuffer, n: int) -> PackedVector2Array:
	var pts := PackedVector2Array()
	pts.resize(n)
	for i in n:
		var x := sp.get_float()
		pts[i] = Vector2(x, sp.get_float())
	return pts

# ---------------------------------------------------------------- yollar, dereler, binalar

const ROAD_W := [13.0, 10.0, 8.0, 6.5, 5.0, 3.5, 3.0, 1.6]

func _build_detail(k: Vector2i, fp_out: Array) -> Node3D:
	var root := Node3D.new()
	root.name = "parca_%d_%d" % [k.x, k.y]
	var sp := _chunk_reader(k)
	if sp == null:
		return root
	var rb := MeshBuf.new()
	var nr := sp.get_u32()
	for r in nr:
		var t := sp.get_u8()
		var flags := sp.get_u8()
		var n := sp.get_u16()
		var pts := _read_pts(sp, n)
		if flags & 2:
			continue  # tünel
		_ribbon(rb, pts, ROAD_W[t], 0.12, flags & 1 != 0, float(t))
	var wb := MeshBuf.new()
	var nw := sp.get_u32()
	for r in nw:
		sp.get_u8()
		var wd := float(sp.get_u8())
		var n := sp.get_u16()
		_ribbon(wb, _read_pts(sp, n), wd, 0.25, false, 0.0)
	var bb := MeshBuf.new()
	var nb := sp.get_u32()
	for r in nb:
		var lv := sp.get_u8()
		var kind := sp.get_u8()
		var n := sp.get_u16()
		var pts := _read_pts(sp, n)
		if _building(bb, pts, lv, kind):
			fp_out.append(pts)
	for pair in [[rb, road_mat, false], [wb, river_mat, false], [bb, building_mat, true]]:
		var buf: MeshBuf = pair[0]
		if buf.idx.is_empty():
			continue
		var mi := MeshInstance3D.new()
		mi.mesh = buf.commit()
		mi.material_override = pair[1]
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if pair[2] else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		root.add_child(mi)
	return root

func _ribbon(buf: MeshBuf, pts: PackedVector2Array, width: float, yoff: float, bridge: bool, tcode: float) -> void:
	if pts.size() < 2:
		return
	var rs := PackedVector2Array()
	for i in pts.size() - 1:
		var a := pts[i]
		var b := pts[i + 1]
		var steps := maxi(1, ceili(a.distance_to(b) / 6.0))
		for s in steps:
			rs.append(a.lerp(b, float(s) / steps))
	rs.append(pts[pts.size() - 1])
	var n := rs.size()
	var total := 0.0
	for i in range(1, n):
		total += rs[i].distance_to(rs[i - 1])
	var h0 := World.height_at(rs[0].x, rs[0].y)
	var h1 := World.height_at(rs[n - 1].x, rs[n - 1].y)
	var start := buf.verts.size()
	var dist := 0.0
	var col := Color(tcode / 255.0, 0, 0)
	for i in n:
		var dir := (rs[mini(i + 1, n - 1)] - rs[maxi(i - 1, 0)]).normalized()
		var perp := Vector2(-dir.y, dir.x) * width * 0.5
		var l := rs[i] + perp
		var r := rs[i] - perp
		if i > 0:
			dist += rs[i].distance_to(rs[i - 1])
		var hl: float
		var hr: float
		if bridge:
			hl = lerpf(h0, h1, dist / maxf(total, 0.01)) + 0.5
			hl = maxf(hl, World.height_at(rs[i].x, rs[i].y) + yoff)
			hr = hl
		else:
			var hc := World.height_at(rs[i].x, rs[i].y)
			hl = maxf(World.height_at(l.x, l.y), hc - width * 0.4) + yoff
			hr = maxf(World.height_at(r.x, r.y), hc - width * 0.4) + yoff
		buf.verts.append(Vector3(l.x, hl, l.y))
		buf.verts.append(Vector3(r.x, hr, r.y))
		buf.norms.append(Vector3.UP)
		buf.norms.append(Vector3.UP)
		buf.uvs.append(Vector2(0.0, dist))
		buf.uvs.append(Vector2(1.0, dist))
		buf.uv2s.append(Vector2.ZERO)
		buf.uv2s.append(Vector2.ZERO)
		buf.cols.append(col)
		buf.cols.append(col)
		if i > 0:
			var b := start + (i - 1) * 2
			buf.idx.append_array([b, b + 2, b + 1, b + 1, b + 2, b + 3])

const WALLS := [Color(0.80, 0.78, 0.74), Color(0.84, 0.8, 0.68), Color(0.74, 0.72, 0.69), Color(0.82, 0.74, 0.62), Color(0.68, 0.66, 0.63), Color(0.55, 0.4, 0.27), Color(0.78, 0.7, 0.68), Color(0.72, 0.76, 0.74)]
const ROOFS := [Color(0.62, 0.22, 0.15), Color(0.42, 0.44, 0.46), Color(0.25, 0.45, 0.42), Color(0.52, 0.2, 0.16), Color(0.33, 0.35, 0.38), Color(0.58, 0.3, 0.2)]

func _building(buf: MeshBuf, pts: PackedVector2Array, levels: int, kind: int) -> bool:
	var n := pts.size()
	if n < 3:
		return false
	var cen := Vector2.ZERO
	for p in pts:
		cen += p
	cen /= n
	var hmin := INF
	var hmax := -INF
	for p in pts:
		var hh := World.height_at(p.x, p.y)
		hmin = minf(hmin, hh)
		hmax = maxf(hmax, hh)
	var area := absf(_area(pts))
	if area < 6.0:
		return false
	var y0 := hmin - 0.6
	var ytop := hmax + levels * 3.0 + 0.3
	var hsh := absi(int(cen.x * 7.0 + cen.y * 13.0))
	var wall: Color = WALLS[hsh % WALLS.size()].srgb_to_linear()
	var roof: Color = ROOFS[(hsh / 7) % ROOFS.size()].srgb_to_linear()
	if kind == 3:
		wall = Color(0.66, 0.67, 0.7).srgb_to_linear()
		roof = Color(0.5, 0.52, 0.55).srgb_to_linear()
	var wall_h := ytop - y0
	var acc := 0.0
	for i in n:
		var a := pts[i]
		var b := pts[(i + 1) % n]
		var ln := a.distance_to(b)
		if ln < 0.05:
			continue
		var d := (b - a) / ln
		var nn := Vector2(d.y, -d.x)
		if nn.dot((a + b) * 0.5 - cen) < 0.0:
			nn = -nn
		var nrm := Vector3(nn.x, 0.0, nn.y)
		var v0 := Vector3(a.x, ytop, a.y)
		var v1 := Vector3(b.x, ytop, b.y)
		var v2 := Vector3(b.x, y0, b.y)
		var v3 := Vector3(a.x, y0, a.y)
		buf.quad(v0, v1, v2, v3, nrm, wall,
			[Vector2(acc, 0.0), Vector2(acc + ln, 0.0), Vector2(acc + ln, wall_h), Vector2(acc, wall_h)],
			Vector2(1.0, wall_h))
		acc += ln
	if area < 700.0 and n <= 16 and kind != 3:
		var rh := clampf(sqrt(area) * 0.28, 1.2, 4.5)
		var apex := Vector3(cen.x, ytop + rh, cen.y)
		var ov := 0.5  # saçak
		for i in n:
			var a := pts[i]
			var b := pts[(i + 1) % n]
			var ea := a + (a - cen).normalized() * ov
			var eb := b + (b - cen).normalized() * ov
			var pa := Vector3(ea.x, ytop - 0.25, ea.y)
			var pb := Vector3(eb.x, ytop - 0.25, eb.y)
			var fn := (pb - pa).cross(apex - pa).normalized()
			if fn.y < 0.0:
				fn = -fn
			buf.tri(pa, pb, apex, fn, roof, Vector2.ZERO)
	else:
		var tris := Geometry2D.triangulate_polygon(pts)
		for t in range(0, tris.size(), 3):
			var a := pts[tris[t]]
			var b := pts[tris[t + 1]]
			var c := pts[tris[t + 2]]
			buf.tri(Vector3(a.x, ytop, a.y), Vector3(b.x, ytop, b.y), Vector3(c.x, ytop, c.y), Vector3.UP, roof, Vector2.ZERO)
	return true

func _area(pts: PackedVector2Array) -> float:
	var s := 0.0
	for i in pts.size():
		var a := pts[i]
		var b := pts[(i + 1) % pts.size()]
		s += a.x * b.y - b.x * a.y
	return s * 0.5

# ---------------------------------------------------------------- ağaçlar

func _build_trees(k: Vector2i) -> Node3D:
	var root := Node3D.new()
	var rng := RandomNumberGenerator.new()
	rng.seed = hash(k)
	var sp := Settings.tree_spacing()
	var org := Vector2(ox + k.x * csize, oz + k.y * csize)
	var lists: Array = [[], [], []]  # iğne yapraklı, yaprak döken, fındık
	var cells := int(csize / sp)
	var blocked := _blocked_cells(k)
	for j in cells:
		for i in cells:
			var x := org.x + (i + rng.randf()) * sp
			var z := org.y + (j + rng.randf()) * sp
			var r := rng.randf()
			var c := World.class_at(x, z)
			var hh := World.height_at(x, z)
			var kind := -1
			match c:
				World.FOREST:
					if r < 0.92 * (1.0 - smoothstep(2050.0, 2300.0, hh)):
						kind = 0 if rng.randf() < 0.1 + 0.85 * smoothstep(650.0, 1250.0, hh) else 1
				World.TEA:
					if r < 0.025:
						kind = 1
				World.MEADOW:
					if r < 0.07:
						kind = 1 if hh < 1000.0 else 0
				World.ALPINE:
					if r < 0.015 and hh < 2000.0:
						kind = 0
				World.FARM:
					if r < 0.55:
						kind = 2
					elif r < 0.6:
						kind = 1
				World.TOWN:
					if r < 0.05:
						kind = 1
			if kind < 0 or hh < 1.0:
				continue
			if blocked.has(Vector2i(floori(x / 4.0), floori(z / 4.0))):
				continue
			if World.normal_at(x, z).y < 0.62:
				continue
			var s := rng.randf_range(0.75, 1.3)
			var b := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s, s * rng.randf_range(0.9, 1.15), s))
			lists[kind].append([Transform3D(b, Vector3(x, hh - 0.3, z)), rng.randf()])
	# LOD: her 500 m'lik alt karede iki katman — yakın (sık) ve uzak (seyrek)
	var near_end := Settings.tree_near_radius()
	var groups := {}
	for t in 3:
		for item in lists[t]:
			var tr: Transform3D = item[0]
			var sx := int((tr.origin.x - org.x) / 500.0)
			var sz := int((tr.origin.z - org.y) / 500.0)
			var layer := 0 if item[1] < 0.3 else 1
			var key := Vector4i(t, sx, sz, layer)
			if not groups.has(key):
				groups[key] = []
			groups[key].append(item)
	for key: Vector4i in groups:
		var items: Array = groups[key]
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_custom_data = true
		mm.mesh = tree_meshes[key.x]
		mm.instance_count = items.size()
		for i in items.size():
			mm.set_instance_transform(i, items[i][0])
			mm.set_instance_custom_data(i, Color(items[i][1], 0, 0, 0))
		var mmi := MultiMeshInstance3D.new()
		mmi.multimesh = mm
		mmi.material_override = tree_mat
		if key.w == 1:
			mmi.visibility_range_end = near_end
			mmi.visibility_range_end_margin = 40.0
		else:
			mmi.visibility_range_end = Settings.tree_radius() + 300.0
		root.add_child(mmi)
	return root

## Yol ve bina olan 4 m'lik hücreler (oraya ağaç dikilmez)
func _blocked_cells(k: Vector2i) -> Dictionary:
	var out := {}
	if not has_data:
		return out
	var sp := _chunk_reader(k)
	if sp == null:
		return out
	var nr := sp.get_u32()
	for r in nr:
		var t := sp.get_u8()
		sp.get_u8()
		var n := sp.get_u16()
		var pts := _read_pts(sp, n)
		var rad := int(ceil(ROAD_W[t] * 0.5 / 4.0)) + 1
		for i in pts.size() - 1:
			var a := pts[i]
			var b := pts[i + 1]
			var steps := maxi(1, ceili(a.distance_to(b) / 3.0))
			for s in steps + 1:
				var p := a.lerp(b, float(s) / steps)
				var cx := floori(p.x / 4.0)
				var cz := floori(p.y / 4.0)
				for dz in range(-rad, rad + 1):
					for dx in range(-rad, rad + 1):
						out[Vector2i(cx + dx, cz + dz)] = true
	var nw := sp.get_u32()
	for r in nw:
		sp.get_u8()
		sp.get_u8()
		var n := sp.get_u16()
		var pts := _read_pts(sp, n)
		for p in pts:
			out[Vector2i(floori(p.x / 4.0), floori(p.y / 4.0))] = true
	var nb := sp.get_u32()
	for r in nb:
		sp.get_u8()
		sp.get_u8()
		var n := sp.get_u16()
		var pts := _read_pts(sp, n)
		var mn := pts[0]
		var mx := pts[0]
		for p in pts:
			mn = mn.min(p)
			mx = mx.max(p)
		for cz in range(floori(mn.y / 4.0) - 1, floori(mx.y / 4.0) + 2):
			for cx in range(floori(mn.x / 4.0) - 1, floori(mx.x / 4.0) + 2):
				out[Vector2i(cx, cz)] = true
	return out

# ---------------------------------------------------------------- çarpışma

## Binaların içinden geçmeyi engelle: noktayı en yakın duvarın dışına it.
func push_out(p: Vector2, r: float) -> Vector2:
	var k := chunk_of(Vector3(p.x, 0, p.y))
	for dz in range(-1, 2):
		for dx in range(-1, 2):
			var list: Array = footprints.get(k + Vector2i(dx, dz), [])
			for poly: PackedVector2Array in list:
				if p.distance_to(poly[0]) > 120.0:
					continue
				var inside := Geometry2D.is_point_in_polygon(p, poly)
				var best := Vector2.ZERO
				var bd := INF
				for i in poly.size():
					var cp := Geometry2D.get_closest_point_to_segment(p, poly[i], poly[(i + 1) % poly.size()])
					var d := cp.distance_to(p)
					if d < bd:
						bd = d
						best = cp
				if inside:
					p = best + (best - p).normalized() * r
				elif bd < r:
					p = best + (p - best).normalized() * r
	return p
