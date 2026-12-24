class_name WorldObj
extends Node2D
## A static island object: tree, bush, rock, mountain... Some give resources.

var kind := ""
var variant := 0
var sc := 1.0
var amount := 1
var max_amount := 1
var regrow := 0.0
var shake := 0.0

func setup(k: String, v: int, s := 1.0) -> void:
	kind = k
	variant = v
	sc = s
	match kind:
		"bush": max_amount = 4
		"fruit": max_amount = 6
		"pine", "tree": max_amount = 3
		"rock": max_amount = 5
		"obsidian": max_amount = 6
		"palm": max_amount = 4
		"deadtree": max_amount = 3
		"log": max_amount = 2
	amount = max_amount
	set_process(false)

func is_food() -> bool:
	return (kind == "bush" or kind == "fruit" or kind == "palm") and amount > 0

func is_wood() -> bool:
	return (kind == "pine" or kind == "tree" or kind == "log" or kind == "deadtree") and amount > 0

func is_stone() -> bool:
	return (kind == "rock" or kind == "obsidian") and amount > 0

func take() -> void:
	amount = max(0, amount - 1)
	shake = 0.4
	set_process(true)
	queue_redraw()

func tick(dt: float) -> void:
	if amount >= max_amount:
		return
	if not is_food_kind() or has_meta("cleared"):
		return  # cut trees and broken rocks do not come back (use "Malzemeleri yenile")
	if G.snow > 0.5:
		return  # nothing grows under the snow
	regrow += dt * maxf(0.3, G.grow_rate())
	if regrow > 240.0:
		regrow = 0.0
		amount += 1
		queue_redraw()

func is_food_kind() -> bool:
	return kind == "bush" or kind == "fruit" or kind == "palm"

func renew() -> void:
	amount = max_amount
	regrow = 0.0
	queue_redraw()

func _process(delta: float) -> void:
	shake -= delta
	if shake <= 0:
		shake = 0
		set_process(false)
	queue_redraw()

func _draw() -> void:
	if Spr.pending:
		return
	var vk := kind == "palm" or kind == "deadtree" or kind == "obsidian"
	if vk:
		G.first_draw("vnesne")
	_draw_obj()
	if vk:
		G.first_draw("vnesne", true)

func _draw_obj() -> void:
	if kind != "mountain":
		var sh := Vector2(sin(shake * 60.0) * 3.0 * shake, 0)
		if Spr.blit(self, Spr.key(kind, variant, amount), sh):
			return
	Art.draw_obj(self, kind, variant, sc, amount, shake)
