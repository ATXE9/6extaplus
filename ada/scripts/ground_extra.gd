extends Node2D
## Bridges and the jail floor, drawn flat on the ground.
var bridges: Array = []
var jail := Vector2.ZERO
const JR := 120.0

func _draw() -> void:
	# jail yard
	Art.ellipse(self, jail, JR + 6, JR * 0.62 + 6, Color("#b8955f"))
	Art.ellipse(self, jail, JR, JR * 0.62, Color("#d8bd86"))
	for b in bridges:
		var c := Vector2(b[0], b[1])
		var ang: float = b[2]
		var ln: float = b[3]
		draw_set_transform(c, ang, Vector2.ONE)
		var w := 44.0
		draw_rect(Rect2(-ln / 2 - 2, -w / 2 - 2, ln + 4, w + 4), Art.OL)
		draw_rect(Rect2(-ln / 2, -w / 2, ln, w), Color("#b5773f"))
		var x := -ln / 2 + 6
		while x < ln / 2:
			draw_line(Vector2(x, -w / 2), Vector2(x, w / 2), Color("#7a4b2a"), 2.0)
			x += 11
		draw_rect(Rect2(-ln / 2, -w / 2 - 6, ln, 6), Color("#8c5a33"))
		draw_rect(Rect2(-ln / 2, w / 2, ln, 6), Color("#8c5a33"))
		draw_rect(Rect2(-ln / 2, -w / 2 - 6, ln, w + 12), Art.OL, false, 2.0)
		draw_set_transform(Vector2.ZERO, 0, Vector2.ONE)
