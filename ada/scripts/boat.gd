extends Node2D
## Brings a new person to the island, or carries someone away.

var kind := 0           # 0 sal, 1 kayik, 2 yat
var from := Vector2.ZERO
var to := Vector2.ZERO
var out_dir := Vector2.DOWN
var shore := Vector2.ZERO
var t := 0.0
var dur := 7.0
var phase := "in"
var passenger = null    # Agent arriving
var rider: Dictionary = {}
var travel := false
var pts: Array = []     # bezier control points for a voyage

func arrive(p_shore: Vector2, p_dir: Vector2, agent) -> void:
	shore = p_shore
	out_dir = p_dir.normalized()
	from = shore + out_dir * 700.0
	to = shore + out_dir * 55.0
	passenger = agent
	rider = agent.look()
	phase = "in"
	position = from

func depart(p_shore: Vector2, p_dir: Vector2, look: Dictionary) -> void:
	shore = p_shore
	out_dir = p_dir.normalized()
	from = shore + out_dir * 40.0
	to = shore + out_dir * 900.0
	rider = look
	phase = "out"
	dur = 9.0
	position = from

func voyage(f_shore: Vector2, f_dir: Vector2, d_shore: Vector2, d_dir: Vector2, agent, look: Dictionary) -> void:
	f_dir = f_dir.normalized()
	d_dir = d_dir.normalized()
	pts = [f_shore + f_dir * 40.0, f_shore + f_dir * 700.0, d_shore + d_dir * 700.0, d_shore + d_dir * 55.0]
	shore = d_shore
	out_dir = d_dir
	passenger = agent
	rider = look
	travel = true
	phase = "in"
	dur = maxf(8.0, f_shore.distance_to(d_shore) / 260.0)
	position = pts[0]

func _process(delta: float) -> void:
	t += delta * max(1.0, G.speed * 0.6)
	var k := clampf(t / dur, 0.0, 1.0)
	var e := 1.0 - pow(1.0 - k, 2.0) if phase == "in" else k * k
	if travel:
		var u := 1.0 - k
		position = pts[0] * u * u * u + pts[1] * 3.0 * u * u * k + pts[2] * 3.0 * u * k * k + pts[3] * k * k * k
		var nx := k + 0.01
		var un := 1.0 - nx
		var ahead: Vector2 = pts[0] * un * un * un + pts[1] * 3.0 * un * un * nx + pts[2] * 3.0 * un * nx * nx + pts[3] * nx * nx * nx
		if absf(ahead.x - position.x) > 0.5:
			out_dir = Vector2(-signf(ahead.x - position.x), 0.0) if k < 0.9 else out_dir
	else:
		position = from.lerp(to, e)
	if phase == "out" and rider.is_empty():
		modulate.a = clampf(1.4 - k * 1.4, 0.0, 1.0)
	if k >= 1.0:
		if phase == "in":
			if travel:
				travel = false
				out_dir = (pts[3] - shore).normalized()
				if passenger and is_instance_valid(passenger):
					passenger.arrive_travel(shore - out_dir * 12.0)
			elif passenger and is_instance_valid(passenger):
				passenger.land(shore - out_dir * 12.0)
			passenger = null
			rider = {}
			phase = "out"
			from = position
			to = position + out_dir * 700.0
			t = 0.0
			dur = 8.0
		else:
			queue_free()
	queue_redraw()

func _draw() -> void:
	var bob := sin(t * 3.0) * 2.0
	var f := -1.0 if out_dir.x > 0 else 1.0
	Art.ellipse(self, Vector2(out_dir.x * 40, 4 + out_dir.y * 16), 32, 7, Color(1, 1, 1, 0.35))
	match kind:
		0:
			for i in 5:
				Art.rect_ol(self, Rect2(-34 + i * 14, -12 + bob, 13, 22), Color("#b5773f"), 2.0)
			draw_line(Vector2(0, -6 + bob), Vector2(0, -60 + bob), Art.OL, 4.0)
			Art.poly_ol(self, PackedVector2Array([Vector2(2, -58 + bob), Vector2(2 + 28 * f, -30 + bob), Vector2(2, -26 + bob)]), Color("#f3ead7"))
		1:
			var hull := PackedVector2Array([Vector2(-40, -10 + bob), Vector2(40, -10 + bob), Vector2(30, 8 + bob), Vector2(-30, 8 + bob)])
			Art.poly_ol(self, hull, Color("#8c5a33"), 2.5)
			draw_line(Vector2(-38, -7 + bob), Vector2(38, -7 + bob), Color("#c99a63"), 3.0)
		_:
			var hull := PackedVector2Array([Vector2(-55 * f, -14 + bob), Vector2(62 * f, -14 + bob), Vector2(42 * f, 10 + bob), Vector2(-45 * f, 10 + bob)])
			Art.poly_ol(self, hull, Color("#f5f7fa"), 2.5)
			draw_line(Vector2(-50, -2 + bob), Vector2(50, -2 + bob), Color("#2f6fdc"), 4.0)
			Art.rect_ol(self, Rect2(-30, -34 + bob, 42, 20), Color("#e3e8ef"), 2.0)
			Art.rect_ol(self, Rect2(-24, -30 + bob, 10, 8), Color("#6fb6e8"), 1.5)
			Art.rect_ol(self, Rect2(-8, -30 + bob, 10, 8), Color("#6fb6e8"), 1.5)
	if not rider.is_empty():
		draw_set_transform(Vector2(0, -2 + bob), 0, Vector2.ONE)
		Art.person(self, rider)
		draw_set_transform(Vector2.ZERO, 0, Vector2.ONE)
