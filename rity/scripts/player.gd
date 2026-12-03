extends Node3D
## Birinci şahıs yürüyüş: arazi yüksekliğine oturur, dik yamaçta yavaşlar, denizde yüzer.

const EYE := 1.7
const WALK := 5.0
const RUN := 14.0

var yaw := 0.0
var pitch := -0.08
var vy := 0.0
var on_ground := true
var move_input := Vector2.ZERO  # x: sağ, y: ileri (joystick)
var running := false
var swimming := false
var chunks: Node
var _bob := 0.0

@onready var cam: Camera3D = $Camera

func look(d: Vector2) -> void:
	var s := 0.0042 * Settings.look_sensitivity
	yaw -= d.x * s
	pitch = clampf(pitch - d.y * s, -1.45, 1.45)

func jump() -> void:
	if on_ground and not swimming:
		vy = 6.5
		on_ground = false

func teleport(x: float, z: float) -> void:
	var p := World.in_bounds(x, z)
	position = Vector3(p.x, maxf(World.height_at(p.x, p.y), -1.35), p.y)
	vy = 0.0

func _keyboard() -> Vector2:
	var v := Vector2.ZERO
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP): v.y += 1
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN): v.y -= 1
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT): v.x += 1
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT): v.x -= 1
	return v

func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and not e.echo:
		if e.keycode == KEY_SPACE: jump()
		if e.keycode == KEY_SHIFT: running = not running

func _physics_process(delta: float) -> void:
	var inp := move_input + _keyboard()
	if inp.length() > 1.0:
		inp = inp.normalized()
	var ground := World.height_at(position.x, position.z)
	swimming = ground < -1.3
	var speed := RUN if running else WALK
	if swimming:
		speed *= 0.45
	var fwd := Vector3(-sin(yaw), 0, -cos(yaw))
	var right := Vector3(cos(yaw), 0, -sin(yaw))
	var step := (fwd * inp.y + right * inp.x) * speed * delta
	var horiz := step.length()
	if horiz > 0.0001:
		var nh := World.height_at(position.x + step.x, position.z + step.z)
		var grade := (nh - ground) / horiz
		if grade > 1.0 and not swimming:
			step *= clampf(1.0 - (grade - 1.0) * 0.8, 0.2, 1.0)  # çok dik yokuşta yavaşla
	var p2 := Vector2(position.x + step.x, position.z + step.z)
	if chunks:
		p2 = chunks.push_out(p2, 0.45)
	p2 = World.in_bounds(p2.x, p2.y)
	position.x = p2.x
	position.z = p2.y
	ground = World.height_at(position.x, position.z)
	if swimming:
		position.y = move_toward(position.y, maxf(ground, -1.35), 8.0 * delta)
		vy = 0.0
		on_ground = true
	else:
		vy -= 22.0 * delta
		position.y += vy * delta
		if position.y <= ground:
			position.y = ground
			vy = 0.0
			on_ground = true
		elif vy <= 0.0 and position.y - ground < maxf(0.4, horiz * 1.6):
			position.y = ground
			vy = 0.0
			on_ground = true
		else:
			on_ground = false
	var moving := inp.length() * (1.0 if on_ground else 0.0)
	_bob += delta * (11.0 if running else 7.5) * moving
	rotation = Vector3(0, yaw, 0)
	cam.rotation = Vector3(pitch, 0, 0)
	cam.position.y = (0.4 if swimming else EYE) + sin(_bob) * 0.045 * moving
	RenderingServer.global_shader_parameter_set("player_pos", position)

func heading_deg() -> float:
	return fposmod(-rad_to_deg(yaw), 360.0)
