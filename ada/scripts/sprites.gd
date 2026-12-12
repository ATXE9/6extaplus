extends Node
## Renders every tree, bush, rock and decoration once into a single texture
## (an atlas). The world then draws one textured quad per object instead of
## dozens of vector shapes, which keeps the game smooth when zoomed out.

const S := 2.0       # atlas pixels per world unit
const PAD := 6
const ATLAS_W := 2048
const SCALE := {"palm": 1.25, "deadtree": 1.25}   # keeps the atlas at 2048x1024

signal built
var ok := false
var pending := false   # atlas being built: draw nothing yet (saves the GPU a huge first frame)
var atlas: Texture2D
var items := {}      # key -> [Rect2 region px, Rect2 world rect relative to origin]

const BOUNDS := {
	"pine": Rect2(-42, -112, 84, 124), "tree": Rect2(-46, -100, 92, 112), "fruit": Rect2(-46, -100, 92, 112),
	"bush": Rect2(-28, -32, 56, 42), "rock": Rect2(-30, -34, 60, 44), "rocke": Rect2(-14, -12, 28, 16),
	"log": Rect2(-40, -24, 80, 32), "stump": Rect2(-16, -16, 32, 22), "reed": Rect2(-16, -42, 32, 46),
	"tuft": Rect2(-7, -14, 14, 16), "flower": Rect2(-10, -10, 20, 20), "mush": Rect2(-10, -16, 20, 18),
	"pebble": Rect2(-8, -6, 16, 11), "lily": Rect2(-14, -12, 28, 24),
	"palm": Rect2(-50, -128, 100, 140), "deadtree": Rect2(-38, -104, 76, 116), "obsidian": Rect2(-30, -34, 60, 44),
}

class Painter extends Node2D:
	var jobs: Array = []
	func _draw() -> void:
		for j in jobs:
			draw_set_transform(j.at, 0, Vector2(j.s, j.s))
			var k: String = j.kind
			match k:
				"stump": Art.stump(self)
				"rocke": Art.draw_obj(self, "rock", 0, 1.0, 0, 0.0)
				"tuft", "flower", "mush", "pebble", "lily": Art.draw_deco(self, k, Vector2.ZERO, j.v)
				_: Art.draw_obj(self, k, j.v, 1.0, j.a, 0.0)
		draw_set_transform(Vector2.ZERO, 0, Vector2.ONE)

func _list() -> Array:
	var l := []
	for v in 3:
		l.append(["pine", v, 3]); l.append(["tree", v, 3]); l.append(["rock", v, 5]); l.append(["reed", v, 1])
	for v in 3:
		for a in 7:
			l.append(["fruit", v, a])
	for v in 2:
		for a in 5:
			l.append(["bush", v, a])
	for v in 2:
		l.append(["deadtree", v, 3])
		for a in 5:
			l.append(["palm", v, a])
	for v in 3:
		l.append(["obsidian", v, 6])
	l.append(["log", 0, 2]); l.append(["stump", 0, 0]); l.append(["rocke", 0, 0])
	for v in 4:
		l.append(["flower", v, 0]); l.append(["lily", v, 0])
	l.append(["tuft", 0, 0]); l.append(["mush", 0, 0]); l.append(["pebble", 0, 0])
	return l

static func key(kind: String, v: int, a: int) -> String:
	match kind:
		"pine", "tree", "deadtree":
			return "stump" if a <= 0 else "%s:%d" % [kind, v]
		"palm":
			return "%s:%d:%d" % [kind, v, a]
		"obsidian":
			return "rocke" if a <= 0 else "obsidian:%d" % v
		"rock":
			return "rocke" if a <= 0 else "rock:%d" % v
		"fruit", "bush":
			return "%s:%d:%d" % [kind, v, a]
		"reed", "flower", "lily":
			return "%s:%d" % [kind, v]
	return kind

func build() -> void:
	pending = true
	var jobs := []
	var x := PAD
	var y := PAD
	var row_h := 0
	var list := _list()
	list.sort_custom(func(p, q): return BOUNDS[p[0]].size.y * SCALE.get(p[0], S) > BOUNDS[q[0]].size.y * SCALE.get(q[0], S))
	for e in list:
		var b: Rect2 = BOUNDS[e[0]]
		var s: float = SCALE.get(e[0], S)
		var w := int(ceil(b.size.x * s)) + PAD
		var h := int(ceil(b.size.y * s)) + PAD
		if x + w > ATLAS_W:
			x = PAD
			y += row_h + PAD
			row_h = 0
		var k := key(e[0], e[1], e[2])
		if not items.has(k):
			jobs.append({"kind": e[0], "v": e[1], "a": e[2], "s": s, "at": Vector2(x + PAD / 2.0, y + PAD / 2.0) - b.position * s})
			items[k] = [Rect2(x + PAD / 2.0, y + PAD / 2.0, b.size.x * s, b.size.y * s), b]
			x += w
			row_h = max(row_h, h)
	var ah := 1
	while ah < y + row_h + PAD:
		ah *= 2
	print("atlas %dx%d" % [ATLAS_W, ah])
	var vp := SubViewport.new()
	vp.size = Vector2i(ATLAS_W, ah)
	vp.transparent_bg = true
	vp.disable_3d = true
	vp.render_target_update_mode = SubViewport.UPDATE_ONCE
	var p := Painter.new()
	p.jobs = jobs
	vp.add_child(p)
	add_child(vp)
	await RenderingServer.frame_post_draw
	await RenderingServer.frame_post_draw
	var img := vp.get_texture().get_image()
	img.fix_alpha_edges()
	img.generate_mipmaps()
	atlas = ImageTexture.create_from_image(img)
	vp.queue_free()
	ok = true
	pending = false
	built.emit()

## Draws a cached sprite with its origin at `at`. Returns false if not available.
func blit(ci: CanvasItem, k: String, at: Vector2) -> bool:
	if not ok or not items.has(k):
		return false
	var it: Array = items[k]
	var b: Rect2 = it[1]
	ci.draw_texture_rect_region(atlas, Rect2(at + b.position, b.size), it[0])
	return true
