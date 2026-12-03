class_name TreeMeshes
extends RefCounted
## Az poligonlu ağaç modelleri: ladin (iğne yapraklı), kestane/kızılağaç (yaprak döken), fındık ocağı.

static func build_all() -> Array[Mesh]:
	return [_conifer(), _deciduous(), _hazel()]

static func _cone(buf: MeshBuf, base: float, top: float, r: float, sides: int, col: Color, off := 0.0) -> void:
	var apex := Vector3(0, top, 0)
	for i in sides:
		var a0 := TAU * (i + off) / sides
		var a1 := TAU * (i + 1 + off) / sides
		var p0 := Vector3(cos(a0) * r, base, sin(a0) * r)
		var p1 := Vector3(cos(a1) * r, base, sin(a1) * r)
		var mid := (p0 + p1) * 0.5
		var n := Vector3(mid.x, r * r / (top - base) * 0.6, mid.z).normalized()
		buf.tri(p0, p1, apex, n, col, Vector2.ZERO)

static func _trunk(buf: MeshBuf, h: float, r: float, col: Color) -> void:
	for i in 5:
		var a0 := TAU * i / 5.0
		var a1 := TAU * (i + 1) / 5.0
		var b0 := Vector3(cos(a0) * r, -0.5, sin(a0) * r)
		var b1 := Vector3(cos(a1) * r, -0.5, sin(a1) * r)
		var n := Vector3(cos((a0 + a1) * 0.5), 0, sin((a0 + a1) * 0.5))
		buf.quad(b0 + Vector3(0, h + 0.5, 0) * 1.0, b1 + Vector3(0, h + 0.5, 0), b1, b0, n, col, [Vector2.ZERO, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO], Vector2.ZERO)

static func _blob(buf: MeshBuf, c: Vector3, rad: Vector3, col: Color, seed: int) -> void:
	# Hafif bozulmuş ikosahedron
	var t := (1.0 + sqrt(5.0)) / 2.0
	var v := [Vector3(-1, t, 0), Vector3(1, t, 0), Vector3(-1, -t, 0), Vector3(1, -t, 0),
		Vector3(0, -1, t), Vector3(0, 1, t), Vector3(0, -1, -t), Vector3(0, 1, -t),
		Vector3(t, 0, -1), Vector3(t, 0, 1), Vector3(-t, 0, -1), Vector3(-t, 0, 1)]
	var rng := RandomNumberGenerator.new()
	rng.seed = seed
	var pv: Array[Vector3] = []
	for p: Vector3 in v:
		pv.append(c + (p.normalized() * rng.randf_range(0.85, 1.12)) * rad)
	var f := [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
		[3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]
	for tri: Array in f:
		var a: Vector3 = pv[tri[0]]
		var b: Vector3 = pv[tri[1]]
		var d: Vector3 = pv[tri[2]]
		var n := ((a + b + d) / 3.0 - c).normalized()
		var shade := 0.75 + 0.35 * clampf(n.y * 0.5 + 0.5, 0.0, 1.0)
		buf.tri(a, b, d, n, col * shade, Vector2.ZERO)

static func _conifer() -> Mesh:
	var buf := MeshBuf.new()
	var green := Color(0.05, 0.12, 0.05)
	_trunk(buf, 3.0, 0.3, Color(0.09, 0.06, 0.04))
	_cone(buf, 2.0, 10.0, 3.2, 6, green)
	_cone(buf, 6.0, 14.5, 2.5, 6, green * 1.1, 0.5)
	_cone(buf, 10.0, 18.0, 1.7, 6, green * 1.2)
	return buf.commit()

static func _deciduous() -> Mesh:
	var buf := MeshBuf.new()
	var leaf := Color(0.09, 0.2, 0.04)
	_trunk(buf, 5.0, 0.35, Color(0.12, 0.09, 0.06))
	_blob(buf, Vector3(0, 7.8, 0), Vector3(4.2, 3.9, 4.2), leaf, 1)
	return buf.commit()

static func _hazel() -> Mesh:
	var buf := MeshBuf.new()
	var leaf := Color(0.11, 0.22, 0.04)
	_blob(buf, Vector3(0, 1.8, 0), Vector3(2.2, 1.9, 2.2), leaf, 3)
	_blob(buf, Vector3(1.0, 2.6, -0.6), Vector3(1.4, 1.3, 1.4), leaf * 1.1, 4)
	return buf.commit()
