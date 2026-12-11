extends Node2D
## A small rabbit that hops around and runs from people.

var vel := Vector2.ZERO
var timer := 0.0
var hop := 0.0
var alive := true
var dead_t := 0.0
var check := 0.0

func _process(delta: float) -> void:
	var dt := delta * G.speed
	if not alive:
		dead_t -= dt
		if dead_t <= 0:
			alive = true
			visible = true
			position = G.random_land_near(G.main.island_center(1), 900.0, [1, 2]) if G.region_at(position) == 1 else G.random_land_near(Vector2(G.WORLD / 2, G.WORLD / 2), G.WORLD * 0.35, [2, 3])
		return
	check -= dt
	if check <= 0:
		check = 0.5
		for a in G.agents:
			if a.position.distance_to(position) < 90 and a.mode != "sleep":
				vel = (position - a.position).normalized() * 110
				timer = 1.5
				break
	timer -= dt
	if timer <= 0:
		timer = randf_range(1.0, 3.0)
		vel = Vector2.ZERO if randf() < 0.5 else Vector2.from_angle(randf() * TAU) * 40
	var np := position + vel * dt
	if G.tile(np) in [1, 2, 3, 5, 6, 7]:
		position = np
	else:
		vel = -vel
	hop += dt * (12.0 if vel.length() > 1 else 0.0)
	queue_redraw()

func catch() -> void:
	alive = false
	visible = false
	dead_t = 90.0

func _draw() -> void:
	var b := -absf(sin(hop)) * 5.0
	var f := -1.0 if vel.x < 0 else 1.0
	Art.shadow(self, Vector2(0, 1), 8, 2.5)
	Art.circ_ol(self, Vector2(-5 * f, -6 + b), 3, Color.WHITE, 1.5)
	var body := Art.ellipse_pts(Vector2(0, -6 + b), 8, 6, 14)
	Art.poly_ol(self, body, Color("#f4f1ea"), 1.8)
	Art.circ_ol(self, Vector2(6 * f, -11 + b), 4.5, Color("#f4f1ea"), 1.8)
	draw_line(Vector2(5 * f, -14 + b), Vector2(3 * f, -23 + b), Art.OL, 4.5)
	draw_line(Vector2(8 * f, -14 + b), Vector2(9 * f, -23 + b), Art.OL, 4.5)
	draw_line(Vector2(5 * f, -14 + b), Vector2(3 * f, -22 + b), Color("#f4f1ea"), 2.5)
	draw_line(Vector2(8 * f, -14 + b), Vector2(9 * f, -22 + b), Color("#f4f1ea"), 2.5)
	draw_circle(Vector2(8 * f, -12 + b), 1.0, Art.OL)
