extends Node2D
## The volcano on Volkan Adası: smoking cone that erupts now and then.

const W := 400.0
const H := 470.0
var t := 0.0
var puffs: Array = []      # [pos, age, size]
var bombs: Array = []      # [from, to, age, dur]
var erupting := 0.0
var bomb_t := 0.0
var crater := Vector2(0, -H)
var thrown: Array = []    # [agent, look, from, age, dur]

func _ready() -> void:
	z_index = 0

func _process(delta: float) -> void:
	var dt := delta * G.speed
	t += delta
	G.erupt_next -= dt
	if G.erupt_next <= 0.0 and erupting <= 0.0:
		start_eruption()
	if erupting > 0.0:
		erupting -= dt
		bomb_t -= dt
		if bomb_t <= 0.0:
			bomb_t = randf_range(0.25, 0.7)
			var land := G.random_land_near(position + Vector2(0, 80), 900.0, [1, 2, 6])
			bombs.append([crater, land - position, 0.0, randf_range(1.4, 2.4)])
		if erupting <= 0.0:
			G.log_event("Yanardağ sakinleşti", Color("#ffcc80"))
	# smoke
	var rate := 0.3 if erupting > 0.0 else 0.45
	if randf() < delta / rate:
		puffs.append([crater + Vector2(randf_range(-30, 30), 0), 0.0, randf_range(18, 30) * (1.3 if erupting > 0.0 else 1.0)])
	for p in puffs:
		p[1] += delta
		p[0] += Vector2(14.0 + sin(t + p[2]) * 6.0, -38.0 * (1.8 if erupting > 0.0 else 1.0)) * delta
	puffs = puffs.filter(func(p): return p[1] < 7.0)
	for b in bombs:
		b[2] += delta * G.speed
		if b[2] >= b[3]:
			_land_bomb(position + b[1])
	bombs = bombs.filter(func(b): return b[2] < b[3])
	for th in thrown:
		th[3] += delta
		if th[3] >= th[4]:
			_fell_in(th[0])
	thrown = thrown.filter(func(th): return th[3] < th[4])
	if erupting > 0.0 and G.main and G.main.cam.position.distance_to(position) < 2200.0:
		G.main.shake = 6.0
	queue_redraw()

func start_eruption() -> void:
	erupting = randf_range(40.0, 70.0)
	G.erupt_next = randf_range(1.0, 2.0) * G.DAY_LEN
	G.log_event("Volkan Adası'nda yanardağ patladı!", Color("#ff6b3d"))
	for a in G.agents:
		if a.landed and G.region_at(a.position) == 1 and a.position.distance_to(position) < 1400.0:
			a.panic(position)

## Throw a person into the crater (player command).
func throw_in(a) -> void:
	var look: Dictionary = a.look()
	look.mode = ""
	look.moving = false
	thrown.append([a, look, a.position - position, 0.0, 2.2])
	a.landed = false
	a.visible = false
	a.set_process(false)
	a.task = ""
	G.log_event("%s yanardağa atılıyor!" % a.nick, Color("#ff6b3d"))
	for o in G.agents:
		if o != a and o.landed and o.position.distance_to(a.position) < 500.0:
			o.say("Hayır! %s!" % a.nick, 2.5)
			o.psych -= 10.0

func _fell_in(a) -> void:
	if not is_instance_valid(a):
		return
	puffs.append([crater, 0.0, 60.0])
	a.position = position + Vector2(randf_range(-200, 200), randf_range(40, 120))
	a.die("yanardağa atıldı")

func _land_bomb(p: Vector2) -> void:
	var lava := 0
	for s in G.structures:
		if is_instance_valid(s) and s.kind == "fire" and not s.lit:
			lava += 1
	if G.tile(p) in [1, 2, 6] and lava < 6:
		var f: Structure = G.main.add_structure("fire", p, null, false)
		f.fuel = 30.0
	for a in G.agents:
		if a.landed and a.position.distance_to(p) < 70.0:
			a.burn(28.0)

func _draw() -> void:
	G.first_draw("yanardağ")
	Art.shadow(self, Vector2(0, 6), W * 1.05, 40)
	var top := H
	var l := PackedVector2Array([Vector2(-W, 0), Vector2(-70, -top), Vector2(70, -top), Vector2(W, 0)])
	Art.poly_ol(self, l, Color("#6e625c"), 4.0)
	draw_colored_polygon(PackedVector2Array([Vector2(10, -top + 2), Vector2(70, -top + 2), Vector2(W - 6, -3), Vector2(W * 0.25, -3)]), Color("#584d48"))
	for i in 5:
		var y := -top * (0.15 + 0.16 * i)
		var x := -W * (1.0 - (0.15 + 0.16 * i)) * 0.55
		draw_polyline(PackedVector2Array([Vector2(x, y), Vector2(x + 20, y + 14), Vector2(x + 44, y + 4)]), Color("#4a403c"), 2.5)
	# lava streaks down the front
	var glow := 0.75 + 0.25 * sin(t * 3.0)
	if erupting > 0.0:
		glow = 1.0
	for side in [-1.0, 1.0]:
		var pts := PackedVector2Array()
		for i in 9:
			var k := i / 8.0
			pts.append(Vector2(side * (18.0 + k * 150.0) + sin(k * 7.0 + side) * 12.0, -top + 6 + k * top * 0.95))
		draw_polyline(pts, Color("#3a2a26"), 16.0)
		draw_polyline(pts, Color(1.0, 0.38, 0.1, glow), 10.0)
		draw_polyline(pts, Color(1.0, 0.82, 0.3, glow), 4.0)
	# crater
	Art.ellipse(self, crater, 74, 18, Art.OL)
	Art.ellipse(self, crater, 70, 15, Color("#3a2a26"))
	Art.ellipse(self, crater + Vector2(0, 2), 56, 10, Color(1.0, 0.42, 0.1, glow))
	Art.ellipse(self, crater + Vector2(0, 2), 30, 5, Color(1.0, 0.85, 0.35, glow))
	for p in puffs:
		var a: float = 1.0 - p[1] / 7.0
		var c := Color(0.35, 0.33, 0.33, 0.5 * a) if erupting > 0.0 else Color(0.85, 0.85, 0.88, 0.45 * a)
		draw_circle(p[0], p[2] * (1.0 + p[1] * 0.5), c)
	for b in bombs:
		var k: float = b[2] / b[3]
		var p: Vector2 = b[0].lerp(b[1], k) + Vector2(0, -sin(k * PI) * 420.0)
		draw_circle(p, 9.0, Color("#3a2a26"))
		draw_circle(p, 6.0, Color("#ff7a1a"))
		draw_circle(p, 3.0, Color("#ffe066"))
	for th in thrown:
		var k: float = th[3] / th[4]
		var p: Vector2 = th[2].lerp(crater, k) + Vector2(0, -sin(k * PI) * 260.0)
		draw_set_transform(p, k * TAU * 2.0, Vector2.ONE * (1.0 - k * 0.5))
		Art.person(self, th[1])
		draw_set_transform(Vector2.ZERO, 0, Vector2.ONE)
	if erupting > 0.0:
		for i in 6:
			var a2 := t * 5.0 + i
			draw_line(crater, crater + Vector2(cos(a2) * 40, -60 - absf(sin(a2 * 1.7)) * 120), Color(1, 0.5, 0.1, 0.8), 6.0)
	Art.pill(self, Vector2(0, -top - 40), "YANARDAĞ", 16, Color("#3a3442"), Color("#ff8a3d"))
	G.first_draw("yanardağ", true)
