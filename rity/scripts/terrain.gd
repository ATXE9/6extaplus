extends Node3D
## Rize arazisi: GPU'da yükseklik haritasıyla yükseltilen iç içe LOD halkaları (clipmap).

const LEVELS := 7

var material: ShaderMaterial
var rings: Array[MeshInstance3D] = []
var grid := 96
var base_cell := 4.0
var snap := 128.0

func setup(mat: ShaderMaterial) -> void:
	material = mat
	rebuild()

func rebuild() -> void:
	for r in rings:
		r.queue_free()
	rings.clear()
	grid = Settings.terrain_grid()
	base_cell = Settings.terrain_base_cell()
	snap = base_cell * pow(2.0, LEVELS - 1)
	for lvl in LEVELS:
		var c := base_cell * pow(2.0, lvl)
		var mi := MeshInstance3D.new()
		mi.mesh = _make_ring(c, lvl > 0, lvl < LEVELS - 1)
		mi.material_override = material
		var ext := grid * c * 0.5
		mi.custom_aabb = AABB(Vector3(-ext, -200.0, -ext), Vector3(ext * 2.0, 4500.0, ext * 2.0))
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF if lvl > 1 else GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		add_child(mi)
		rings.append(mi)

func extent() -> float:
	return grid * base_cell * pow(2.0, LEVELS - 1) * 0.5

func update_center(p: Vector3) -> void:
	var cx := snappedf(p.x, snap)
	var cz := snappedf(p.z, snap)
	for r in rings:
		r.position = Vector3(cx, 0.0, cz)

## Bir LOD halkası: grid x grid hücre, ortası (iç halka için) boş.
func _make_ring(c: float, hollow: bool, stitch: bool) -> ArrayMesh:
	var n := grid
	var verts := PackedVector3Array()
	var uvs := PackedVector2Array()
	var uv2s := PackedVector2Array()
	var idx := PackedInt32Array()
	var half := n / 2
	var lo := n / 4
	var hi := n * 3 / 4
	verts.resize((n + 1) * (n + 1))
	uvs.resize(verts.size())
	uv2s.resize(verts.size())
	for j in n + 1:
		for i in n + 1:
			var k := j * (n + 1) + i
			verts[k] = Vector3((i - half) * c, 0.0, (j - half) * c)
			uvs[k] = Vector2(c, 0.0)
			var e := Vector2.ZERO
			if stitch:
				# Dış kenardaki tek indeksli köşeler: üst halkanın kenarına otursun
				if (j == 0 or j == n) and i % 2 == 1:
					e = Vector2(c, 0.0)
				elif (i == 0 or i == n) and j % 2 == 1:
					e = Vector2(0.0, c)
			uv2s[k] = e
	for j in n:
		for i in n:
			if hollow and i >= lo and i < hi and j >= lo and j < hi:
				continue
			var a := j * (n + 1) + i
			var b := a + 1
			var d := a + n + 1
			var e2 := d + 1
			if (i + j) % 2 == 0:
				idx.append_array([a, b, e2, a, e2, d])
			else:
				idx.append_array([a, b, d, b, e2, d])
	var arr := []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = verts
	arr[Mesh.ARRAY_TEX_UV] = uvs
	arr[Mesh.ARRAY_TEX_UV2] = uv2s
	arr[Mesh.ARRAY_INDEX] = idx
	var nrm := PackedVector3Array()
	nrm.resize(verts.size())
	nrm.fill(Vector3.UP)
	var tan := PackedFloat32Array()
	tan.resize(verts.size() * 4)
	for i in verts.size():
		tan[i * 4] = 1.0
		tan[i * 4 + 3] = 1.0
	arr[Mesh.ARRAY_NORMAL] = nrm
	arr[Mesh.ARRAY_TANGENT] = tan
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	return m
