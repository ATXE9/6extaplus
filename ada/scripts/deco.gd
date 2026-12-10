extends Node2D
## Draws a chunk of flat decorations (flowers, tufts, lilies...) once.
var items: Array = []

func _draw() -> void:
	for it in items:
		Art.draw_deco(self, it[0], Vector2(it[1], it[2]) - position, int(it[3]))
