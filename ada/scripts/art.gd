class_name Art
extends RefCounted
## Cartoon drawing helpers shared by every world object.

const OL := Color("#2b3530")
const SHADOW := Color(0, 0, 0, 0.18)
static var _pills := {}

static func ellipse_pts(c: Vector2, rx: float, ry: float, n := 20) -> PackedVector2Array:
	var p := PackedVector2Array()
	for i in n:
		var a := TAU * i / n
		p.append(c + Vector2(cos(a) * rx, sin(a) * ry))
	return p

static func ellipse(ci: CanvasItem, c: Vector2, rx: float, ry: float, col: Color) -> void:
	ci.draw_colored_polygon(ellipse_pts(c, rx, ry), col)

static func shadow(ci: CanvasItem, c: Vector2, rx: float, ry: float) -> void:
	ellipse(ci, c, rx, ry, SHADOW)

static func poly_ol(ci: CanvasItem, pts: PackedVector2Array, fill: Color, w := 2.5) -> void:
	ci.draw_colored_polygon(pts, fill)
	var c := pts.duplicate()
	c.append(pts[0])
	ci.draw_polyline(c, OL, w, true)

static func rect_ol(ci: CanvasItem, r: Rect2, fill: Color, w := 2.5) -> void:
	ci.draw_rect(r, fill)
	ci.draw_rect(r, OL, false, w)

static func circ_ol(ci: CanvasItem, c: Vector2, r: float, fill: Color, w := 2.5) -> void:
	ci.draw_circle(c, r + w, OL)
	ci.draw_circle(c, r, fill)

static func blobs(ci: CanvasItem, list: Array, fill: Color, light: Color) -> void:
	# list of [Vector2, radius]; outlines first so the union keeps one outline
	for b in list:
		ci.draw_circle(b[0], b[1] + 2.6, OL)
	for b in list:
		ci.draw_circle(b[0], b[1], fill)
	var top = list[0]
	for b in list:
		if b[0].y < top[0].y:
			top = b
	ci.draw_circle(top[0] + Vector2(-top[1] * 0.3, -top[1] * 0.3), top[1] * 0.38, light)

# ---------------------------------------------------------------- static objects
static func draw_obj(ci: CanvasItem, kind: String, v: int, sc: float, amount: int, shake: float) -> void:
	var sh := Vector2(sin(shake * 60.0) * 3.0 * shake, 0)
	match kind:
		"pine":
			if amount <= 0:
				stump(ci); return
			var s := 0.85 + 0.15 * v
			shadow(ci, Vector2(0, 2), 26 * s, 8 * s)
			rect_ol(ci, Rect2(-5 * s, -16 * s, 10 * s, 18 * s), Color("#7a4b2a"))
			var cols := [Color("#2f8a4c"), Color("#34935a"), Color("#2a7d44")]
			var dark := Color("#256e3c")
			for t in 3:
				var w := (34 - t * 8) * s
				var y0 := (-14 - t * 22) * s
				var hgt := 34 * s
				var tri := PackedVector2Array([Vector2(-w, y0) + sh, Vector2(w, y0) + sh, Vector2(0, y0 - hgt) + sh * 1.5])
				poly_ol(ci, tri, cols[v % 3])
				ci.draw_colored_polygon(PackedVector2Array([Vector2(0, y0 - hgt + 4) + sh * 1.5, Vector2(w - 4, y0 - 2) + sh, Vector2(2, y0 - 2) + sh]), dark)
		"tree", "fruit":
			if amount <= 0 and kind == "tree":
				stump(ci); return
			var s := 0.9 + 0.12 * v
			shadow(ci, Vector2(0, 2), 30 * s, 9 * s)
			rect_ol(ci, Rect2(-5 * s, -26 * s, 10 * s, 28 * s), Color("#7a4b2a"))
			var g := Color("#3f9e47") if kind == "tree" else Color("#46a84c")
			var bl := [[Vector2(0, -58 * s) + sh, 22.0 * s], [Vector2(-17 * s, -40 * s) + sh, 17.0 * s],
				[Vector2(17 * s, -40 * s) + sh, 17.0 * s], [Vector2(0, -36 * s) + sh, 18.0 * s]]
			blobs(ci, bl, g, Color("#5cc062"))
			if kind == "fruit":
				var spots := [Vector2(-12, -48), Vector2(8, -60), Vector2(14, -38), Vector2(-4, -34), Vector2(-18, -36), Vector2(4, -50)]
				for i in min(amount, spots.size()):
					circ_ol(ci, spots[i] * s + sh, 3.6, Color("#e5383b"), 1.5)
		"bush":
			shadow(ci, Vector2(0, 2), 22, 6)
			var bl := [[Vector2(0, -14) + sh, 13.0], [Vector2(-12, -8) + sh, 10.0], [Vector2(12, -8) + sh, 10.0]]
			blobs(ci, bl, Color("#3e9a45"), Color("#58b75c"))
			var spots := [Vector2(-10, -10), Vector2(3, -18), Vector2(10, -8), Vector2(-2, -7)]
			for i in min(amount, 4):
				circ_ol(ci, spots[i] + sh, 3.2, Color("#d62f4b") if v == 0 else Color("#6a3fd1"), 1.4)
		"rock":
			if amount <= 0:
				shadow(ci, Vector2(0, 0), 10, 3)
				circ_ol(ci, Vector2(0, -3), 4, Color("#9aa3ad"), 1.5)
				return
			var s := 0.8 + 0.2 * v
			shadow(ci, Vector2(0, 1), 22 * s, 6 * s)
			var pts := ellipse_pts(Vector2(0, -10 * s) + sh, 20 * s, 13 * s, 16)
			poly_ol(ci, pts, Color("#9aa3ad"))
			ellipse(ci, Vector2(-6 * s, -15 * s) + sh, 8 * s, 4 * s, Color("#c3cad1"))
		"log":
			if amount <= 0:
				return
			shadow(ci, Vector2(0, 1), 34, 6)
			var r := Rect2(-30, -14, 60, 13)
			ci.draw_rect(r, Color("#8c5a33"))
			ci.draw_rect(r, OL, false, 2.5)
			circ_ol(ci, Vector2(-30, -7.5), 6.5, Color("#c99a63"), 2.0)
			ci.draw_arc(Vector2(-30, -7.5), 3, 0, TAU, 12, Color("#8c5a33"), 1.2)
		"palm":
			var s := 0.95 + 0.1 * v
			var lean := 10.0 if v == 0 else -10.0
			shadow(ci, Vector2(lean * 0.6, 2), 30 * s, 8 * s)
			var top := Vector2(lean, -86 * s) + sh
			var trunk := PackedVector2Array()
			for i in 9:
				var tt := i / 8.0
				trunk.append(Vector2(lean * tt * tt, -86 * s * tt) + sh * tt)
			ci.draw_polyline(trunk, OL, 11.0)
			ci.draw_polyline(trunk, Color("#9c6b3f"), 7.0)
			for i in range(1, 8, 2):
				ci.draw_circle(trunk[i], 2.2, Color("#7a4b2a"))
			for a in [-2.7, -2.0, -1.2, -0.45, 0.25]:
				var tip := top + Vector2(cos(a) * 40, sin(a) * 26 + 16) * s
				var mid := (top + tip) / 2 + Vector2(0, -8)
				var leaf := PackedVector2Array([top, mid + Vector2(0, -6), tip, mid + Vector2(0, 5)])
				poly_ol(ci, leaf, Color("#3f9e47"), 2.0)
				ci.draw_line(top, tip, Color("#2f7d3a"), 1.5)
			var cs := [Vector2(-6, 4), Vector2(5, 5), Vector2(0, 9), Vector2(-10, 9)]
			for i in min(amount, 4):
				circ_ol(ci, top + cs[i] * s, 4.2, Color("#7a4b2a"), 1.5)
		"deadtree":
			if amount <= 0:
				stump(ci); return
			var s := 0.9 + 0.15 * v
			shadow(ci, Vector2(0, 2), 20 * s, 6 * s)
			var br := [[Vector2(0, 0), Vector2(0, -70)], [Vector2(0, -40), Vector2(-24, -66)], [Vector2(0, -52), Vector2(22, -78)],
				[Vector2(-14, -55), Vector2(-26, -80)], [Vector2(0, -68), Vector2(-6, -88)], [Vector2(12, -66), Vector2(28, -70)]]
			for b in br:
				ci.draw_line(b[0] * s + sh, b[1] * s + sh, OL, 8.0 if b == br[0] else 5.5)
			for b in br:
				ci.draw_line(b[0] * s + sh, b[1] * s + sh, Color("#5b4636"), 5.0 if b == br[0] else 3.0)
		"obsidian":
			if amount <= 0:
				shadow(ci, Vector2(0, 0), 10, 3)
				circ_ol(ci, Vector2(0, -3), 4, Color("#2d2833"), 1.5)
				return
			var s := 0.8 + 0.2 * v
			shadow(ci, Vector2(0, 1), 22 * s, 6 * s)
			var pts := PackedVector2Array([Vector2(-20, 0), Vector2(-16, -14), Vector2(-4, -24), Vector2(8, -20), Vector2(19, -8), Vector2(16, 0)])
			for i in pts.size():
				pts[i] = pts[i] * s + sh
			poly_ol(ci, pts, Color("#2d2833"))
			ci.draw_colored_polygon(PackedVector2Array([Vector2(-4, -22) * s + sh, Vector2(6, -18) * s + sh, Vector2(-2, -10) * s + sh]), Color("#6d5a8a"))
		"reed":
			for i in 3:
				var x := -5.0 + i * 5.0 + v
				ci.draw_line(Vector2(x, 0), Vector2(x + (i - 1) * 2.0, -22 - i * 3), Color("#3c7a33"), 2.0)
				ci.draw_line(Vector2(x + (i - 1) * 2.0, -20 - i * 3), Vector2(x + (i - 1) * 2.0, -30 - i * 3), Color("#7a4b2a"), 4.0)
		"mountain":
			var w := 160.0 * sc
			var hgt := 270.0 * sc
			shadow(ci, Vector2(0, 4), w * 1.05, 22 * sc)
			var top := Vector2(0, -hgt)
			poly_ol(ci, PackedVector2Array([Vector2(-w, 0), top, Vector2(w, 0)]), Color("#8d95a5"), 3.5)
			ci.draw_colored_polygon(PackedVector2Array([top + Vector2(2, 4), Vector2(w - 5, -2), Vector2(w * 0.1, -2)]), Color("#727a8b"))
			var sn := 0.27
			var snow := PackedVector2Array([top, Vector2(w * sn, -hgt * (1 - sn)), Vector2(w * 0.1, -hgt * (1 - sn * 0.7)),
				Vector2(-w * 0.08, -hgt * (1 - sn)), Vector2(-w * sn, -hgt * (1 - sn))])
			poly_ol(ci, snow, Color("#f4f7fb"), 3.0)
			for i in 3:
				var y := -hgt * (0.25 + 0.15 * i)
				ci.draw_polyline(PackedVector2Array([Vector2(w * 0.2 + i * 8, y), Vector2(w * 0.32 + i * 8, y + 10), Vector2(w * 0.46 + i * 6, y)]), Color("#5d6474"), 2.0)

static func stump(ci: CanvasItem) -> void:
	shadow(ci, Vector2(0, 1), 12, 4)
	rect_ol(ci, Rect2(-7, -9, 14, 9), Color("#7a4b2a"), 2.0)
	ellipse(ci, Vector2(0, -9), 7, 3, Color("#c99a63"))

# ---------------------------------------------------------------- flat decorations
const FLOWER_COLS := [Color("#9b6bd6"), Color("#f2994a"), Color("#f7f7f7"), Color("#ee6a9b")]

static func draw_deco(ci: CanvasItem, kind: String, p: Vector2, v: int) -> void:
	match kind:
		"tuft":
			var c := Color("#4f9a3a")
			ci.draw_line(p, p + Vector2(-4, -9), c, 2.0)
			ci.draw_line(p, p + Vector2(0, -11), c, 2.0)
			ci.draw_line(p, p + Vector2(4, -9), c, 2.0)
		"flower":
			var c: Color = FLOWER_COLS[v]
			for i in 5:
				var a := TAU * i / 5.0
				var q := p + Vector2(cos(a), sin(a)) * 4.2
				ci.draw_circle(q, 3.6, OL)
			for i in 5:
				var a := TAU * i / 5.0
				ci.draw_circle(p + Vector2(cos(a), sin(a)) * 4.2, 2.6, c)
			ci.draw_circle(p, 2.4, Color("#f5c518"))
		"mush":
			ci.draw_rect(Rect2(p + Vector2(-2, -6), Vector2(4, 6)), Color("#f3ead7"))
			var cap := PackedVector2Array()
			for i in 9:
				var a := PI + PI * i / 8.0
				cap.append(p + Vector2(cos(a) * 7, -6 + sin(a) * 6))
			poly_ol(ci, cap, Color("#e04848"), 1.5)
			ci.draw_circle(p + Vector2(-2.5, -9), 1.3, Color.WHITE)
			ci.draw_circle(p + Vector2(2.5, -8), 1.1, Color.WHITE)
		"pebble":
			ellipse(ci, p, 6, 4, Color("#8f98a2"))
			ellipse(ci, p + Vector2(-1.5, -1.5), 3, 1.6, Color("#c3cad1"))
		"lily":
			var pts := PackedVector2Array([p])
			for i in 15:
				var a := 0.5 + (TAU - 1.0) * i / 14.0 + v
				pts.append(p + Vector2(cos(a), sin(a) * 0.8) * 11)
			poly_ol(ci, pts, Color("#4caf50"), 1.8)

# ---------------------------------------------------------------- people
## d: shirt, pants, skin, hair, hs (hair style), photo, full, phase, moving, facing, mode ("", "sleep", "swim")
static func person(ci: CanvasItem, d: Dictionary) -> void:
	var mode: String = d.get("mode", "")
	var ph: float = d.get("phase", 0.0)
	var mv: bool = d.get("moving", false)
	var sw := sin(ph) * 5.0 if mv else 0.0
	var photo: Texture2D = d.get("photo")
	if mode == "sleep":
		shadow(ci, Vector2(0, 0), 26, 6)
		ci.draw_set_transform(Vector2(0, -6), -PI / 2, Vector2.ONE)
		_body(ci, d, 0.0, photo)
		ci.draw_set_transform(Vector2.ZERO, 0, Vector2.ONE)
		return
	if mode == "swim":
		ellipse(ci, Vector2(0, -2), 20, 6, Color(1, 1, 1, 0.45))
		ci.draw_arc(Vector2(0, -2), 24, 0, TAU, 24, Color(1, 1, 1, 0.35), 1.5)
		ci.draw_set_transform(Vector2(0, 34), 0, Vector2.ONE)
		_upper(ci, d, 0.0, photo)
		ci.draw_set_transform(Vector2.ZERO, 0, Vector2.ONE)
		return
	shadow(ci, Vector2(0, 0), 13, 4)
	_body(ci, d, sw, photo)

static func _body(ci: CanvasItem, d: Dictionary, sw: float, photo: Texture2D) -> void:
	if photo != null and d.get("full", false):
		var h := 62.0
		var asp := float(photo.get_width()) / maxf(1.0, float(photo.get_height()))
		var w := h * asp
		var bob := absf(sw) * 0.3
		ci.draw_texture_rect(photo, Rect2(-w / 2, -h - bob, w, h), false)
		return
	var pants: Color = d.get("pants", Color("#2f3a55"))
	# legs
	ci.draw_line(Vector2(-3.5, -22), Vector2(-3.5 + sw, -1), OL, 8.5)
	ci.draw_line(Vector2(3.5, -22), Vector2(3.5 - sw, -1), OL, 8.5)
	ci.draw_line(Vector2(-3.5, -22), Vector2(-3.5 + sw, -2), pants, 5.5)
	ci.draw_line(Vector2(3.5, -22), Vector2(3.5 - sw, -2), pants, 5.5)
	ellipse(ci, Vector2(-4 + sw, -1), 4.5, 2.6, Color("#222"))
	ellipse(ci, Vector2(4 - sw, -1), 4.5, 2.6, Color("#222"))
	if d.get("g", "m") == "f":
		var sk: Color = d.get("shirt", Color.WHITE).darkened(0.15)
		poly_ol(ci, PackedVector2Array([Vector2(-10, -25), Vector2(10, -25), Vector2(13, -10), Vector2(-13, -10)]), sk, 2.0)
	_upper(ci, d, sw, photo)

static func _upper(ci: CanvasItem, d: Dictionary, sw: float, photo: Texture2D) -> void:
	var shirt: Color = d.get("shirt", Color.WHITE)
	var skin: Color = d.get("skin", Color("#f1c27d"))
	# arms behind body
	if d.get("zz", false):
		var fx: float = d.get("facing", 1.0) * 16.0
		for sx in [-6.0, 6.0]:
			ci.draw_line(Vector2(sx, -40), Vector2(sx + fx, -40), OL, 7.5)
			ci.draw_line(Vector2(sx, -40), Vector2(sx + fx, -40), shirt.darkened(0.12), 4.5)
			ci.draw_circle(Vector2(sx + fx, -40), 3.0, skin)
		sw = 1000.0
	if sw < 999.0:
		_arms(ci, shirt, skin, sw)
	var t := Rect2(-9, -43, 18, 22)
	ci.draw_rect(t.grow(1.3), OL)
	ci.draw_rect(t, shirt)
	ci.draw_rect(Rect2(-9, -25, 18, 3), shirt.darkened(0.2))
	_head(ci, d, photo, skin)

static func _arms(ci: CanvasItem, shirt: Color, skin: Color, sw: float) -> void:
	ci.draw_line(Vector2(-9, -39), Vector2(-11 - sw * 0.6, -25), OL, 7.5)
	ci.draw_line(Vector2(9, -39), Vector2(11 + sw * 0.6, -25), OL, 7.5)
	ci.draw_line(Vector2(-9, -39), Vector2(-11 - sw * 0.6, -26), shirt.darkened(0.12), 4.5)
	ci.draw_line(Vector2(9, -39), Vector2(11 + sw * 0.6, -26), shirt.darkened(0.12), 4.5)
	ci.draw_circle(Vector2(-11 - sw * 0.6, -24), 3.0, skin)
	ci.draw_circle(Vector2(11 + sw * 0.6, -24), 3.0, skin)

static func _head(ci: CanvasItem, d: Dictionary, photo: Texture2D, skin: Color) -> void:
	# head
	var hc := Vector2(0, -52)
	if photo != null:
		var pts := ellipse_pts(hc, 11, 11, 24)
		var uvs := PackedVector2Array()
		for q in pts:
			uvs.append((q - hc) / 22.0 + Vector2(0.5, 0.5))
		ci.draw_circle(hc, 13, OL)
		ci.draw_colored_polygon(pts, Color.WHITE, uvs, photo)
		return
	var hair: Color = d.get("hair", Color("#3b2a1e"))
	var hs: int = d.get("hs", 0)
	var f: float = d.get("facing", 1.0)
	var fem: bool = d.get("g", "m") == "f"
	if hs == 1:
		var back := Rect2(hc.x - 12, hc.y - 6, 24, 21)
		ci.draw_rect(back.grow(2.0), OL)
		ci.draw_rect(back, hair)
	elif hs == 4:
		circ_ol(ci, hc + Vector2(-11 * (1 if f >= 0 else -1), 2), 5.0, hair, 2.0)
	ci.draw_rect(Rect2(-3, -46, 6, 4), skin.darkened(0.1))
	circ_ol(ci, hc, 9.5, skin, 2.3)
	match hs:
		0:
			ci.draw_colored_polygon(PackedVector2Array([hc + Vector2(-10, -1), hc + Vector2(-9, -7), hc + Vector2(-3, -11), hc + Vector2(5, -11), hc + Vector2(10, -6), hc + Vector2(10, -1), hc + Vector2(3, -5), hc + Vector2(-4, -4)]), hair)
		1:
			ci.draw_colored_polygon(PackedVector2Array([hc + Vector2(-11, 10), hc + Vector2(-11, -4), hc + Vector2(-6, -11), hc + Vector2(6, -11), hc + Vector2(11, -4), hc + Vector2(11, 10), hc + Vector2(7, 10), hc + Vector2(8, -3), hc + Vector2(-8, -3), hc + Vector2(-7, 10)]), hair)
		2:
			ci.draw_arc(hc, 9.5, PI * 1.1, PI * 1.9, 10, hair, 4.0)
		3:
			ci.draw_colored_polygon(PackedVector2Array([hc + Vector2(-10, -2), hc + Vector2(-8, -9), hc + Vector2(0, -12), hc + Vector2(8, -9), hc + Vector2(10, -2), hc + Vector2(0, -6)]), hair)
			ci.draw_circle(hc + Vector2(0, -14), 4.5, hair)
		4:
			ci.draw_colored_polygon(PackedVector2Array([hc + Vector2(-10, 0), hc + Vector2(-9, -7), hc + Vector2(-3, -11), hc + Vector2(5, -11), hc + Vector2(10, -6), hc + Vector2(10, 0), hc + Vector2(4, -5), hc + Vector2(-5, -4)]), hair)
		5:
			ci.draw_colored_polygon(PackedVector2Array([hc + Vector2(-10, -2), hc + Vector2(-10, -9), hc + Vector2(-6, -8), hc + Vector2(-4, -14), hc + Vector2(-1, -9), hc + Vector2(2, -14), hc + Vector2(4, -9), hc + Vector2(8, -12), hc + Vector2(8, -7), hc + Vector2(10, -2), hc + Vector2(4, -5), hc + Vector2(-4, -5)]), hair)
	if d.get("beard", false):
		ci.draw_arc(hc + Vector2(0, 1), 8.5, 0.25, PI - 0.25, 10, hair, 3.5)
	if fem:
		ci.draw_line(hc + Vector2(-4.6 + f, -1.2), hc + Vector2(-5.8 + f, -2.6), OL, 1.2)
		ci.draw_line(hc + Vector2(4.6 + f, -1.2), hc + Vector2(5.8 + f, -2.6), OL, 1.2)
		ci.draw_circle(hc + Vector2(-5.5 + f, 3.0), 1.6, Color(1, 0.5, 0.5, 0.45))
		ci.draw_circle(hc + Vector2(5.5 + f, 3.0), 1.6, Color(1, 0.5, 0.5, 0.45))
	ci.draw_circle(hc + Vector2(-3.2 + f, 0.5), 1.3, OL)
	ci.draw_circle(hc + Vector2(3.2 + f, 0.5), 1.3, OL)
	ci.draw_arc(hc + Vector2(f, 3.5), 2.5, 0.3, PI - 0.3, 6, OL, 1.2)

static func pill(ci: CanvasItem, center: Vector2, text: String, size: int, bg: Color, fg: Color, dot := Color(0, 0, 0, 0)) -> void:
	var font := ThemeDB.fallback_font
	var tw := font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, size).x
	var extra := 10.0 if dot.a > 0 else 0.0
	var r := Rect2(center.x - tw / 2 - 8 - extra / 2, center.y - size * 0.75, tw + 16 + extra, size * 1.45)
	var ck := bg.to_html() + str(int(r.size.y))
	var sb: StyleBoxFlat = _pills.get(ck)
	if sb == null:
		sb = StyleBoxFlat.new()
		sb.bg_color = bg
		sb.border_color = OL
		sb.set_border_width_all(2)
		sb.set_corner_radius_all(int(r.size.y / 2))
		_pills[ck] = sb
	sb.draw(ci.get_canvas_item(), r)
	if dot.a > 0:
		ci.draw_circle(Vector2(r.position.x + 9, center.y - 0.5), 5, OL)
		ci.draw_circle(Vector2(r.position.x + 9, center.y - 0.5), 3.8, dot)
	ci.draw_string(font, Vector2(r.position.x + 8 + extra, center.y + size * 0.36), text, HORIZONTAL_ALIGNMENT_LEFT, -1, size, fg)
