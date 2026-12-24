class_name Structure
extends Node2D
## Houses, campfires, rafts under construction and graves.

var kind := "house"
var owner_agent = null
var owner_name := ""
var note := ""
var progress := 0.0
var fuel := 0.0
var stock := 0     # goods on the shelf (shops)
var till := 0      # wood paid by customers, waiting for the owner
var flour := 0     # wheat stored at a bakery
var fire := 0.0    # 0 = not burning, 1 = fully ablaze
var bhp := 1.0     # how much of the building is left (burns down at 0)
var spread_t := 5.0
var fdraw := 0.0
var t := 0.0
var roof := Color("#c0503f")
var light: PointLight2D
var lit := true      # lava fires from the volcano have no light (lights are heavy on phones)

func _ready() -> void:
	if kind == "fire" and lit:
		light = PointLight2D.new()
		var g := GradientTexture2D.new()
		g.fill = GradientTexture2D.FILL_RADIAL
		g.fill_from = Vector2(0.5, 0.5)
		g.fill_to = Vector2(1.0, 0.5)
		var gr := Gradient.new()
		gr.set_color(0, Color(1, 1, 1, 1))
		gr.set_color(1, Color(1, 1, 1, 0))
		g.gradient = gr
		g.width = 128
		g.height = 128
		light.texture = g
		light.texture_scale = 4.0
		light.color = Color(1.0, 0.65, 0.3)
		light.energy = 1.1
		light.position = Vector2(0, -10)
		add_child(light)
	set_process(kind == "fire" or kind == "snowman" or kind == "secret" or kind == "city" or kind == "field" or fire > 0.0)

func burning() -> bool:
	return kind == "fire" and fuel > 0

func done() -> bool:
	return progress >= 1.0

var check := 1.0
func _process(delta: float) -> void:
	if fire > 0.0:
		_burn(delta)
		if not is_instance_valid(self) or is_queued_for_deletion():
			return
	if kind == "house" or kind == "grave":
		return
	if kind == "field":
		if progress < 1.0 and G.snow < 0.5:
			var before := progress
			progress = minf(1.0, progress + delta * G.speed / 450.0 * (1.6 if G.rainy() else 1.0) * G.grow_rate())
			if int(before * 8) != int(progress * 8):
				queue_redraw()
		return
	if kind == "secret":
		_search(delta)
		return
	if kind == "city":
		if note == "cesme" or note == "firin" or note == "kule" or note == "lamba":
			t += delta
			check -= delta
			if check <= 0.0:   # a few redraws a second is enough for the animations
				check = 0.12
				queue_redraw()
		return
	if kind == "snowman":
		if G.snow < 0.15:
			progress -= delta * G.speed / 60.0
			modulate.a = clampf(progress, 0.0, 1.0)
			if progress <= 0.0:
				G.structures.erase(self)
				queue_free()
		else:
			progress = 1.0
			modulate.a = 1.0
		return
	t += delta
	fuel -= delta * G.speed
	if light:
		light.energy = 0.9 + 0.2 * sin(t * 9.0) + 0.1 * sin(t * 23.0)
	if fuel <= 0:
		G.structures.erase(self)
		queue_free()
	queue_redraw()

func _burn(delta: float) -> void:
	var dt := delta * G.speed
	fire = minf(1.0, fire + dt * (0.012 if not G.rainy() else -0.02))
	bhp -= dt * fire * 0.006
	modulate = Color(1, 1, 1).lerp(Color(0.42, 0.37, 0.34), clampf(1.0 - bhp, 0.0, 1.0) * 0.8)
	fdraw -= delta
	if fdraw <= 0.0:
		fdraw = 0.07
		queue_redraw()
	if fire > 0.6:
		spread_t -= dt
		if spread_t <= 0.0:
			spread_t = 6.0
			for s in G.structures:
				if s != self and G.can_burn(s) and s.fire <= 0.0 and s.position.distance_to(position) < 200.0 and randf() < 0.3:
					G.ignite(s, " Yangın yandaki binaya sıçradı.")
					break
	if fire <= 0.0:
		put_out()
	elif bhp <= 0.0:
		destroy("%s yanıp kül oldu!" % G.place_name(self))

func destroy(msg: String) -> void:
	G.log_event(msg, Color("#ff5252"))
	for a in G.agents:
		if a.house == self:
			a.house = null
		if typeof(a.tgt) == TYPE_OBJECT and a.tgt == self:
			a.finish()
	G.structures.erase(self)
	queue_free()

func refresh_look() -> void:
	modulate = Color(1, 1, 1).lerp(Color(0.42, 0.37, 0.34), clampf(1.0 - bhp, 0.0, 1.0) * 0.8)
	queue_redraw()

func _cracks() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = int(position.x * 7.0 + position.y * 13.0)
	var n := 1 + int((1.0 - bhp) * 4.0)
	for i in n:
		var p := Vector2(rng.randf_range(-35, 35), rng.randf_range(-55, -12))
		var pts := PackedVector2Array([p])
		for j in 4:
			p += Vector2(rng.randf_range(-7, 7), rng.randf_range(4, 9))
			pts.append(p)
		draw_polyline(pts, Color(0.15, 0.1, 0.08, 0.85), 2.0)

func put_out() -> void:
	if fire <= 0.0 and has_meta("out"):
		return
	fire = 0.0
	set_meta("out", true)
	G.log_event("Yangın söndürüldü: %s kurtarıldı!" % G.place_name(self), Color("#81d4fa"))
	set_process(kind in ["fire", "snowman", "secret", "city", "field"])
	queue_redraw()

func _flames() -> void:
	var tt := Time.get_ticks_msec() / 1000.0
	var w := 90.0 if kind == "city" else 70.0
	var n := 2 + int(fire * 5)
	for i in n:
		var x := -w / 2 + (i + 0.5) * w / n
		var h := (24.0 + fire * 38.0) * (0.75 + 0.25 * sin(tt * 9.0 + i * 1.7))
		var base := -30.0 - 20.0 * fire
		var pts := PackedVector2Array([Vector2(x - 11, base + 10), Vector2(x - 6, base - h * 0.5), Vector2(x + sin(tt * 7 + i) * 4, base - h), Vector2(x + 6, base - h * 0.5), Vector2(x + 11, base + 10)])
		draw_colored_polygon(pts, Color("#ff6d00"))
		var inner := PackedVector2Array([Vector2(x - 5, base + 8), Vector2(x, base - h * 0.55), Vector2(x + 5, base + 8)])
		draw_colored_polygon(inner, Color("#ffd54f"))
	for i in 3:
		var k := fmod(tt * 0.5 + i / 3.0, 1.0)
		draw_circle(Vector2(sin(tt + i * 2.0) * 14, -70 - fire * 30 - k * 70), 10 + k * 14, Color(0.3, 0.3, 0.3, 0.45 * (1.0 - k)))

func _field() -> void:
	if Spr.pending:
		return
	var w := 120.0
	var h := 60.0
	Art.rect_ol(self, Rect2(-w / 2, -h / 2, w, h), Color("#7b5a3a"), 2.5)
	var rows := 5
	for r in rows:
		var y := -h / 2 + 7 + r * (h - 14) / (rows - 1)
		draw_line(Vector2(-w / 2 + 5, y), Vector2(w / 2 - 5, y), Color("#5d4128"), 2.0)
		if progress > 0.05:
			var ripe := progress >= 1.0
			var col := Color("#e8c547") if ripe else Color("#6abf4b").lerp(Color("#c9c24a"), clampf((progress - 0.5) * 2.0, 0.0, 1.0))
			var hh := 4.0 + 14.0 * progress
			for i in 9:
				var x := -w / 2 + 10 + i * (w - 20) / 8.0
				draw_line(Vector2(x, y), Vector2(x - 1.5, y - hh), col.darkened(0.25), 2.0)
				if progress > 0.55:
					Art.ellipse(self, Vector2(x - 1.5, y - hh), 2.2, 4.0, col)
	# little fence posts
	for x in [-w / 2, w / 2]:
		for y in [-h / 2, h / 2]:
			Art.rect_ol(self, Rect2(x - 3, y - 10, 6, 12), Color("#a07040"), 1.5)
	var txt := "%s tarlası" % G.gen(owner_name) if owner_name != "" else "Sahipsiz tarla"
	if progress >= 1.0:
		txt += " · Hasat zamanı!"
	Art.pill(self, Vector2(0, -h / 2 - 16), txt, 10, Color(1, 1, 1, 0.85), Color("#333"))

func _draw() -> void:
	_draw_kind()
	if bhp < 0.97 and (kind == "house" or kind == "city") and progress >= 1.0:
		_cracks()
	if fire > 0.0:
		_flames()

func _draw_kind() -> void:
	match kind:
		"house": _house()
		"fire": _fire()
		"grave": _grave()
		"snowman": _snowman()
		"secret": _secret()
		"city": _city()
		"field": _field()

func _house() -> void:
	var w := 74.0
	var hgt := 46.0
	Art.shadow(self, Vector2(0, 2), 50, 10)
	if progress < 0.35:
		for x in [-w / 2, -w / 6, w / 6, w / 2]:
			Art.rect_ol(self, Rect2(x - 3, -hgt * progress / 0.35, 6, hgt * progress / 0.35), Color("#8c5a33"), 2.0)
	else:
		var wall := Rect2(-w / 2, -hgt, w, hgt)
		Art.rect_ol(self, wall, Color("#c98d55"), 2.5)
		for y in range(-hgt + 9, 0, 9):
			draw_line(Vector2(-w / 2, y), Vector2(w / 2, y), Color("#a8713f"), 1.5)
		Art.rect_ol(self, Rect2(-10, -28, 20, 28), Color("#7a4b2a"), 2.0)
		draw_circle(Vector2(6, -14), 2.0, Color("#f5c518"))
		var lit := G.is_night()
		Art.rect_ol(self, Rect2(16, -34, 14, 12), Color("#ffd66b") if lit else Color("#9fd3f5"), 2.0)
		Art.rect_ol(self, Rect2(-30, -34, 14, 12), Color("#ffd66b") if lit else Color("#9fd3f5"), 2.0)
		if progress >= 0.7:
			var r := PackedVector2Array([Vector2(-w / 2 - 10, -hgt), Vector2(0, -hgt - 40), Vector2(w / 2 + 10, -hgt)])
			Art.poly_ol(self, r, roof, 3.0)
			draw_colored_polygon(PackedVector2Array([Vector2(0, -hgt - 37), Vector2(w / 2 + 6, -hgt - 1), Vector2(2, -hgt - 1)]), roof.darkened(0.18))
	if progress < 1.0:
		var bw := 60.0
		draw_rect(Rect2(-bw / 2, 10, bw, 7), Art.OL)
		draw_rect(Rect2(-bw / 2 + 1.5, 11.5, (bw - 3) * progress, 4), Color("#ffd54a"))
	if owner_name != "":
		Art.pill(self, Vector2(0, -hgt - 54), owner_name + " evi", 12, Color(1, 1, 1, 0.85), Color("#333"))

## Town buildings on Ana Ada (note = type).
func _city() -> void:
	if Spr.pending:
		return  # keep the first frame light
	var ol := Art.OL
	var night := G.is_night()
	var win := Color("#ffd66b") if night else Color("#9fd3f5")
	Art.shadow(self, Vector2(0, 2), 58, 11)
	if progress < 0.4:
		# scaffolding and a pile of planks
		var h := 70.0 * progress / 0.4
		for x in [-44.0, -15.0, 15.0, 44.0]:
			Art.rect_ol(self, Rect2(x - 3, -h, 6, h), Color("#8c5a33"), 2.0)
		if h > 20:
			draw_line(Vector2(-44, -h * 0.6), Vector2(44, -h * 0.6), Color("#6d4425"), 3.0)
		Art.rect_ol(self, Rect2(-30, -8, 60, 8), Color("#b07a45"), 2.0)
	else:
		match note:
			"belediye":
				Art.rect_ol(self, Rect2(-62, -64, 124, 64), Color("#ece4d4"), 2.5)
				Art.poly_ol(self, PackedVector2Array([Vector2(-70, -64), Vector2(0, -98), Vector2(70, -64)]), Color("#b85c48"), 3.0)
				for x in [-48.0, -24.0, 18.0, 42.0]:
					Art.rect_ol(self, Rect2(x, -56, 7, 56), Color("#fffaf0"), 1.5)
				Art.rect_ol(self, Rect2(-10, -34, 20, 34), Color("#7a4b2a"), 2.0)
				Art.rect_ol(self, Rect2(-72, -6, 144, 7), Color("#bdb3a2"), 2.0)
				draw_line(Vector2(0, -98), Vector2(0, -130), ol, 2.5)
				Art.poly_ol(self, PackedVector2Array([Vector2(1, -130), Vector2(28, -123), Vector2(1, -116)]), Color("#e74c3c"), 2.0)
			"dukkan":
				var wall := Color.from_hsv(fmod(position.x * 0.013, 1.0), 0.35, 0.92)
				Art.rect_ol(self, Rect2(-46, -60, 92, 60), wall, 2.5)
				Art.rect_ol(self, Rect2(-50, -70, 100, 12), wall.darkened(0.35), 2.5)
				for i in 6:
					var c := Color("#e74c3c") if i % 2 == 0 else Color("#fdfdfd")
					Art.poly_ol(self, PackedVector2Array([Vector2(-48 + i * 16, -58), Vector2(-32 + i * 16, -58), Vector2(-32 + i * 16, -46), Vector2(-48 + i * 16, -46)]), c, 1.5)
				Art.rect_ol(self, Rect2(-36, -38, 34, 24), win, 2.0)
				Art.rect_ol(self, Rect2(10, -38, 20, 38), Color("#7a4b2a"), 2.0)
			"firin":
				Art.rect_ol(self, Rect2(-44, -56, 88, 56), Color("#c9643f"), 2.5)
				for y in range(-48, 0, 10):
					draw_line(Vector2(-44, y), Vector2(44, y), Color("#a54e30"), 1.2)
				Art.poly_ol(self, PackedVector2Array([Vector2(-52, -56), Vector2(0, -84), Vector2(52, -56)]), Color("#5d4037"), 3.0)
				Art.rect_ol(self, Rect2(20, -94, 12, 26), Color("#8d6e63"), 2.0)
				draw_circle(Vector2(26 + sin(t) * 2, -104), 6, Color(1, 1, 1, 0.5))
				Art.circ_ol(self, Vector2(-14, -30), 12, Color("#ff9f43") if night else Color("#3b2a20"), 2.0)
				Art.rect_ol(self, Rect2(10, -36, 22, 36), Color("#7a4b2a"), 2.0)
				Art.ellipse(self, Vector2(0, -64), 13, 6, Color("#e0a458"))
			"pazar":
				for x in [-40.0, 36.0]:
					Art.rect_ol(self, Rect2(x, -58, 5, 58), Color("#8c5a33"), 1.5)
				for i in 5:
					var c2 := Color("#3b82f6") if i % 2 == 0 else Color("#fdfdfd")
					Art.poly_ol(self, PackedVector2Array([Vector2(-46 + i * 18, -66), Vector2(-28 + i * 18, -66), Vector2(-28 + i * 18, -52), Vector2(-46 + i * 18, -52)]), c2, 1.5)
				Art.rect_ol(self, Rect2(-44, -26, 88, 12), Color("#b07a45"), 2.0)
				var fr := [Color("#e74c3c"), Color("#f5b82e"), Color("#22c55e"), Color("#ff8c42")]
				for i in 7:
					draw_circle(Vector2(-36 + i * 12, -30), 5, fr[i % 4])
				Art.rect_ol(self, Rect2(-40, -14, 80, 14), Color("#8c5a33"), 2.0)
			"hastane":
				Art.rect_ol(self, Rect2(-60, -70, 120, 70), Color("#f5f7fa"), 2.5)
				Art.rect_ol(self, Rect2(-66, -78, 132, 10), Color("#cfd8dc"), 2.5)
				for x in [-50.0, -30.0, 18.0, 38.0]:
					Art.rect_ol(self, Rect2(x, -56, 13, 13), win, 1.8)
					Art.rect_ol(self, Rect2(x, -32, 13, 13), win, 1.8)
				Art.rect_ol(self, Rect2(-12, -36, 24, 36), Color("#90caf9"), 2.0)
				draw_line(Vector2(0, -36), Vector2(0, 0), ol, 1.5)
				Art.rect_ol(self, Rect2(-15, -106, 30, 30), Color("#ffffff"), 2.0)
				draw_rect(Rect2(-4, -102, 8, 22), Color("#e53935"))
				draw_rect(Rect2(-11, -95, 22, 8), Color("#e53935"))
			"liman", "iskele":
				var arr: Array = G.nearest_arrival(position)
				var dv := Vector2(arr[2], arr[3])
				var side := Vector2(-dv.y, dv.x)
				var tip := dv * 120.0
				var pier := PackedVector2Array([side * 12, side * 12 + tip, -side * 12 + tip, -side * 12])
				Art.poly_ol(self, pier, Color("#b07a45"), 2.5)
				for i in 6:
					var q := dv * (12.0 + i * 20.0)
					draw_line(q + side * 12, q - side * 12, Color("#8c5a33"), 1.5)
				# docked ferry
				var bp := tip + side * 34 - dv * 20
				var hull := PackedVector2Array([bp - dv * 38 - side * 12, bp + dv * 38 - side * 12, bp + dv * 46, bp + dv * 38 + side * 12, bp - dv * 38 + side * 12])
				Art.poly_ol(self, hull, Color("#eceff1"), 2.5)
				Art.rect_ol(self, Rect2(bp.x - 12, bp.y - 24, 24, 16), Color("#4fc3f7"), 2.0)
				draw_rect(Rect2(bp.x - 2, bp.y - 40, 4, 16), Color("#e53935"))
				if note == "liman":
					Art.rect_ol(self, Rect2(-28, -44, 56, 44), Color("#d7ccc8"), 2.5)
					Art.poly_ol(self, PackedVector2Array([Vector2(-34, -44), Vector2(0, -66), Vector2(34, -44)]), Color("#1565c0"), 2.5)
					Art.rect_ol(self, Rect2(-8, -26, 16, 26), Color("#7a4b2a"), 2.0)
					Art.pill(self, Vector2(0, -82), "LİMAN · Volkan Adası feribotu", 10, Color("#81d4fa"), Color("#0d2a3a"))
				else:
					Art.pill(self, Vector2(0, -40), "İSKELE · Ana Ada feribotu", 10, Color("#81d4fa"), Color("#0d2a3a"))
			"lamba":
				Art.rect_ol(self, Rect2(-3, -80, 6, 80), Color("#37474f"), 1.5)
				Art.rect_ol(self, Rect2(-9, -94, 18, 16), Color("#ffe08a") if night else Color("#cfd8dc"), 2.0)
				if night:
					draw_circle(Vector2(0, -86), 28, Color(1, 0.85, 0.4, 0.18))
			"kule":
				Art.rect_ol(self, Rect2(-20, -130, 40, 130), Color("#cbbfa8"), 2.5)
				for y in range(-120, 0, 16):
					draw_line(Vector2(-20, y), Vector2(20, y), Color("#a99c84"), 1.2)
				Art.poly_ol(self, PackedVector2Array([Vector2(-26, -130), Vector2(0, -164), Vector2(26, -130)]), Color("#3e6b8a"), 2.5)
				Art.circ_ol(self, Vector2(0, -104), 13, Color("#fffaf0"), 2.0)
				var hr := G.hours
				draw_line(Vector2(0, -104), Vector2(0, -104) + Vector2(sin(hr / 12.0 * TAU), -cos(hr / 12.0 * TAU)) * 7, ol, 2.0)
				draw_line(Vector2(0, -104), Vector2(0, -104) + Vector2(sin(hr * TAU), -cos(hr * TAU)) * 10, ol, 1.5)
				Art.rect_ol(self, Rect2(-8, -24, 16, 24), Color("#7a4b2a"), 2.0)
			"cesme":
				Art.ellipse(self, Vector2(0, -6), 46, 18, ol)
				Art.ellipse(self, Vector2(0, -8), 43, 15, Color("#b0a593"))
				Art.ellipse(self, Vector2(0, -10), 35, 10, Color("#59b2f0"))
				Art.rect_ol(self, Rect2(-5, -44, 10, 34), Color("#b0a593"), 2.0)
				Art.circ_ol(self, Vector2(0, -46), 8, Color("#b0a593"), 2.0)
				var s := fmod(t * 2.0, 1.0)
				draw_circle(Vector2(-10 * s - 4, -46 + 30 * s * s), 2.5, Color("#8fd0fb"))
				draw_circle(Vector2(10 * s + 4, -46 + 30 * s * s), 2.5, Color("#8fd0fb"))
	if progress < 1.0:
		var bw := 64.0
		draw_rect(Rect2(-bw / 2, 10, bw, 7), Art.OL)
		draw_rect(Rect2(-bw / 2 + 1.5, 11.5, (bw - 3) * progress, 4), Color("#ffb74d"))
	if progress >= 1.0 and G.SHOP_ITEM.has(note):
		Art.pill(self, Vector2(0, -92), "%s · %d %s" % [G.shop_title(self), stock, G.SHOP_ITEM[note]], 11, Color(1, 1, 1, 0.88), Color("#333"))
	if note == "belediye" and progress >= 1.0:
		Art.pill(self, Vector2(0, -146), "ADA ŞEHRİ", 15, Color("#ffcc80"), Color("#3a2a1a"))

func _fire() -> void:
	Art.shadow(self, Vector2(0, 2), 20, 6)
	for a in [-0.5, 0.5, 0.0]:
		var d := Vector2(cos(a), sin(a) * 0.4) * 14
		draw_line(-d + Vector2(0, -2), d + Vector2(0, -2), Art.OL, 7.0)
		draw_line(-d + Vector2(0, -2), d + Vector2(0, -2), Color("#7a4b2a"), 4.5)
	var f := 1.0 + 0.15 * sin(t * 12.0)
	draw_colored_polygon(PackedVector2Array([Vector2(-10, -4), Vector2(-6, -18 * f), Vector2(0, -28 * f), Vector2(6, -16 * f), Vector2(10, -4)]), Color("#ff7a1a"))
	draw_colored_polygon(PackedVector2Array([Vector2(-5, -4), Vector2(-2, -14 * f), Vector2(1, -19 * f), Vector2(5, -10 * f), Vector2(5, -4)]), Color("#ffd23f"))

func _snowman() -> void:
	Art.shadow(self, Vector2(0, 2), 18, 5)
	Art.circ_ol(self, Vector2(0, -14), 15, Color("#f7fbff"))
	Art.circ_ol(self, Vector2(0, -38), 11, Color("#f7fbff"))
	Art.circ_ol(self, Vector2(0, -56), 8, Color("#f7fbff"))
	draw_circle(Vector2(-3, -58), 1.4, Art.OL)
	draw_circle(Vector2(3, -58), 1.4, Art.OL)
	draw_colored_polygon(PackedVector2Array([Vector2(0, -55), Vector2(9, -53), Vector2(0, -52)]), Color("#ff8c1a"))
	draw_line(Vector2(-6, -48), Vector2(6, -48), Color("#d62f4b"), 4.0)
	draw_line(Vector2(-10, -38), Vector2(-24, -48), Color("#7a4b2a"), 2.5)
	draw_line(Vector2(10, -38), Vector2(24, -48), Color("#7a4b2a"), 2.5)
	draw_circle(Vector2(0, -38), 1.5, Art.OL)
	draw_circle(Vector2(0, -32), 1.5, Art.OL)
	Art.rect_ol(self, Rect2(-7, -72, 14, 10), Color("#2b2b2b"), 2.0)
	draw_rect(Rect2(-10, -63, 20, 3), Color("#2b2b2b"))

## Someone walking by may notice a hidden body (easy while not yet buried).
func _search(delta: float) -> void:
	check -= delta * G.speed
	if check > 0.0:
		return
	check = 1.0
	for a in G.agents:
		if not a.landed or a.nick == note or a.mode == "sleep" or a.jailed > 0.0:
			continue
		var d: float = a.position.distance_to(position)
		var p := 0.0
		if progress < 1.0:
			p = 0.6 if d < 160.0 else 0.0
		elif d < 70.0:
			p = {"Avcı": 0.12, "Doktor": 0.1, "Korkak": 0.02}.get(a.pers, 0.05)
		if p > 0.0 and randf() < p:
			Agent.reveal(self, a)
			return

func _secret() -> void:
	if progress < 1.0:
		# the body still lies on the ground, half covered with earth
		if has_meta("look"):
			draw_set_transform(Vector2(0, -4), -PI / 2, Vector2.ONE)
			Art.person(self, get_meta("look"))
			draw_set_transform(Vector2.ZERO, 0, Vector2.ONE)
		else:
			Art.ellipse(self, Vector2(0, -4), 26, 9, Color("#8a7a68"))
		Art.ellipse(self, Vector2(6, 0), 30 * progress, 10 * progress, Color("#6b4f33"))
		return
	# buried: only a small patch of fresh earth
	Art.ellipse(self, Vector2(0, 0), 22, 7, Color(0.42, 0.31, 0.2, 0.55))
	draw_circle(Vector2(-8, -1), 2.0, Color(0.3, 0.22, 0.15, 0.6))
	draw_circle(Vector2(7, 1), 1.6, Color(0.3, 0.22, 0.15, 0.6))

func _grave() -> void:
	Art.shadow(self, Vector2(0, 2), 16, 5)
	var p := PackedVector2Array([Vector2(-12, 0), Vector2(-12, -22), Vector2(-8, -30), Vector2(8, -30), Vector2(12, -22), Vector2(12, 0)])
	Art.poly_ol(self, p, Color("#a3abb5"))
	draw_line(Vector2(0, -27), Vector2(0, -17), Color("#6b7380"), 2.5)
	draw_line(Vector2(-5, -23), Vector2(5, -23), Color("#6b7380"), 2.5)
	draw_rect(Rect2(-16, -2, 32, 5), Color("#7a5a3a"))
	draw_string(ThemeDB.fallback_font, Vector2(-11, -12), "RIP", HORIZONTAL_ALIGNMENT_CENTER, 22, 8, Color("#4b5260"))
	Art.pill(self, Vector2(0, -44), owner_name, 12, Color(1, 1, 1, 0.85), Color("#333"))
	if note != "":
		Art.pill(self, Vector2(0, 16), note, 10, Color(0, 0, 0, 0.55), Color.WHITE)
