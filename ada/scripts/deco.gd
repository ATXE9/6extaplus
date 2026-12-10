extends Node2D
## Draws a chunk of flat decorations (flowers, tufts, lilies...) once.
var items: Array = []

func _draw() -> void:
	if Spr.ok:
		for it in items:
			Spr.blit(self, Spr.key(it[0], int(it[3]), 0), Vector2(it[1], it[2]) - position)
		return
	for it in items:
		Art.draw_deco(self, it[0], Vector2(it[1], it[2]) - position, int(it[3]))
