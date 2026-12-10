extends Node2D
## Screen-space rain / snow and lightning flashes.

var drops := []
var flash := 0.0
var next_bolt := 5.0
var t := 0.0

func _process(delta: float) -> void:
	t += delta
	var sz := get_viewport_rect().size
	var w := G.weather
	var want := 0
	match w:
		"Yağmurlu": want = 150
		"Fırtına": want = 260
		"Karlı": want = 140
	while drops.size() < want:
		drops.append(Vector3(randf() * sz.x, randf() * sz.y, randf()))
	if drops.size() > want:
		drops.resize(want)
	var snow := w == "Karlı"
	for i in drops.size():
		var d: Vector3 = drops[i]
		if snow:
			d.y += delta * (60.0 + d.z * 50.0)
			d.x += delta * (sin(t * 1.3 + d.z * 9.0) * 25.0 + 10.0)
		else:
			d.y += delta * (900.0 + d.z * 400.0)
			d.x -= delta * (180.0 if w == "Fırtına" else 90.0)
		if d.y > sz.y + 10:
			d.y = -10
			d.x = randf() * (sz.x + 200)
		if d.x < -20:
			d.x += sz.x + 40
		if d.x > sz.x + 20:
			d.x -= sz.x + 40
		drops[i] = d
	if w == "Fırtına":
		next_bolt -= delta
		if next_bolt <= 0.0:
			next_bolt = randf_range(4.0, 12.0)
			flash = 1.0
	flash = maxf(0.0, flash - delta * 2.5)
	visible = want > 0 or flash > 0.0
	queue_redraw()

func _draw() -> void:
	var sz := get_viewport_rect().size
	if G.weather != "Güneşli" and G.weather != "Bulutlu":
		draw_rect(Rect2(Vector2.ZERO, sz), Color(0.2, 0.25, 0.35, 0.12 if G.weather == "Karlı" else 0.2))
	if G.weather == "Karlı":
		for d in drops:
			draw_circle(Vector2(d.x, d.y), 2.0 + d.z * 2.5, Color(1, 1, 1, 0.9))
	else:
		var dx := -12.0 if G.weather == "Fırtına" else -6.0
		for d in drops:
			draw_line(Vector2(d.x, d.y), Vector2(d.x + dx, d.y + 22 + d.z * 10), Color(0.8, 0.88, 1.0, 0.55), 2.0)
	if flash > 0.0:
		draw_rect(Rect2(Vector2.ZERO, sz), Color(1, 1, 1, flash * 0.7))
