class_name MeshBuf
extends RefCounted
## Basit mesh oluşturucu (iş parçacığında kullanılabilir).

var verts := PackedVector3Array()
var norms := PackedVector3Array()
var uvs := PackedVector2Array()
var uv2s := PackedVector2Array()
var cols := PackedColorArray()
var idx := PackedInt32Array()

func _v(p: Vector3, n: Vector3, c: Color, uv: Vector2, uv2: Vector2) -> int:
	verts.append(p)
	norms.append(n)
	cols.append(c)
	uvs.append(uv)
	uv2s.append(uv2)
	return verts.size() - 1

## Ön yüzü n yönüne bakan üçgen (Godot: saat yönü ön yüz)
func tri(a: Vector3, b: Vector3, c: Vector3, n: Vector3, col: Color, uv2: Vector2, ua := Vector2.ZERO, ub := Vector2.ZERO, uc := Vector2.ZERO) -> void:
	if (c - a).cross(b - a).dot(n) < 0.0:
		var t := b
		b = c
		c = t
		var tu := ub
		ub = uc
		uc = tu
	var i := _v(a, n, col, ua, uv2)
	_v(b, n, col, ub, uv2)
	_v(c, n, col, uc, uv2)
	idx.append_array([i, i + 1, i + 2])

func quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, n: Vector3, col: Color, quv: Array, uv2: Vector2) -> void:
	tri(a, b, c, n, col, uv2, quv[0], quv[1], quv[2])
	tri(a, c, d, n, col, uv2, quv[0], quv[2], quv[3])

func commit() -> ArrayMesh:
	var arr := []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = verts
	arr[Mesh.ARRAY_NORMAL] = norms
	arr[Mesh.ARRAY_COLOR] = cols
	arr[Mesh.ARRAY_TEX_UV] = uvs
	arr[Mesh.ARRAY_TEX_UV2] = uv2s
	arr[Mesh.ARRAY_INDEX] = idx
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	return m
