extends Node2D
## Half of the jail fence (back or front) so people are drawn inside it.
var front := false
var center := Vector2.ZERO
const JR := 120.0

func _draw() -> void:
	var pts := []
	var n := 22
	for i in n + 1:
		var a := PI + PI * i / n if not front else PI * i / n
		pts.append(center + Vector2(cos(a) * JR, sin(a) * JR * 0.62) - position)
	for i in pts.size() - 1:
		var p0: Vector2 = pts[i]
		var p1: Vector2 = pts[i + 1]
		if front and i in [10, 11]:
			continue  # gate opening
		for h in [-12.0, -22.0]:
			draw_line(p0 + Vector2(0, h), p1 + Vector2(0, h), Art.OL, 6.0)
			draw_line(p0 + Vector2(0, h), p1 + Vector2(0, h), Color("#9a6a3c"), 3.5)
	for i in pts.size():
		var p: Vector2 = pts[i]
		draw_rect(Rect2(p + Vector2(-3.5, -30), Vector2(7, 31)), Art.OL)
		draw_rect(Rect2(p + Vector2(-2, -29), Vector2(4, 28)), Color("#7a4b2a"))
	if not front:
		var s := center + Vector2(0, -JR * 0.62 - 36) - position
		Art.pill(self, s, "HAPİSHANE", 14, Color("#3a3442"), Color("#ffd54a"))
