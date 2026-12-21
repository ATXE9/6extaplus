class_name Structure
extends Node2D
## Houses, campfires, rafts under construction and graves.

var kind := "house"
var owner_agent = null
var owner_name := ""
var note := ""
var progress := 0.0
var fuel := 0.0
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
	set_process(kind == "fire" or kind == "snowman" or kind == "secret")

func burning() -> bool:
	return kind == "fire" and fuel > 0

func done() -> bool:
	return progress >= 1.0

var check := 1.0
func _process(delta: float) -> void:
	if kind == "secret":
		_search(delta)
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

func _draw() -> void:
	match kind:
		"house": _house()
		"fire": _fire()
		"grave": _grave()
		"snowman": _snowman()
		"secret": _secret()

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
