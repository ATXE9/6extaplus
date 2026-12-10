extends Node2D
## Builds the island scene, runs time, camera and touch input.

var ground: Sprite2D
var extra: Node2D
var world: Node2D
var cam: Camera2D
var tint: CanvasModulate
var ui
var jail_pos := Vector2.ZERO
var selected: Agent = null
var follow: Agent = null
var pick_attacker: Agent = null
var res_tick := 0.0

var touches := {}
var tap_start := Vector2.ZERO
var tap_ms := 0
var tap_moved := false
var pinch_d := 0.0
var pinch_z := 1.0

var args := {}

func _ready() -> void:
	G.main = self
	for a in OS.get_cmdline_user_args():
		var kv := a.trim_prefix("--").split("=", true, 1)
		args[kv[0]] = kv[1] if kv.size() > 1 else "1"
	RenderingServer.set_default_clear_color(Color("#3f9ee6"))
	ground = Sprite2D.new()
	ground.texture = load("res://data/ground.png")
	ground.centered = false
	ground.scale = Vector2.ONE * (G.WORLD / ground.texture.get_width())
	ground.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	add_child(ground)
	jail_pos = Vector2(G.info.jail[0], G.info.jail[1])
	extra = preload("res://scripts/ground_extra.gd").new()
	extra.bridges = G.info.bridges
	extra.jail = jail_pos
	add_child(extra)
	_build_deco()
	world = Node2D.new()
	world.y_sort_enabled = true
	add_child(world)
	G.world = world
	_build_objects()
	tint = CanvasModulate.new()
	add_child(tint)
	cam = Camera2D.new()
	add_child(cam)
	cam.position = jail_pos + Vector2(0, 260)
	cam.zoom = Vector2.ONE * 1.1
	ui = preload("res://scripts/ui.gd").new()
	add_child(ui)
	# first residents arrive by boat
	var n := int(args.get("people", "7"))
	for i in n:
		get_tree().create_timer(0.4 + i * 1.6).timeout.connect(func(): spawn_agent({}))
	if args.has("speed"):
		G.speed = float(args.speed)
	if args.has("zoom"):
		cam.zoom = Vector2.ONE * float(args.zoom)
	if args.has("at"):
		var p: PackedStringArray = args.at.split(",")
		cam.position = Vector2(float(p[0]), float(p[1]))
	if args.has("hour"):
		G.hours = float(args.hour)
	if args.has("shot"):
		_shot()
	get_tree().set_auto_accept_quit(false)

func _shot() -> void:
	await get_tree().create_timer(float(args.get("wait", "6"))).timeout
	if args.has("select") and G.agents.size() > 0:
		var who: Agent = G.agents[0]
		if args.has("house"):
			for a in G.agents:
				if a.house and a.house.done():
					who = a
		select(who)
		cam.position = (who.house.position if args.has("house") and who.house else who.position) + Vector2(0, 150)
	if args.has("create"):
		ui.open_create()
	if args.has("photo"):
		ui.c_mode.selected = int(args.get("full", "0"))
		ui._on_file(true, PackedStringArray([args.photo]))
	if args.has("log"):
		ui.open_log()
	await get_tree().create_timer(1.0).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(args.shot)
	print("SHOT ", args.shot)
	get_tree().quit()

func island_center() -> Vector2:
	return Vector2(G.WORLD / 2, G.WORLD / 2)

func _build_deco() -> void:
	var cs := 600.0
	var chunks := {}
	for d in G.info.deco:
		var k := Vector2i(int(d[1] / cs), int(d[2] / cs))
		if not chunks.has(k):
			chunks[k] = []
		chunks[k].append(d)
	var script := preload("res://scripts/deco.gd")
	for k in chunks:
		var n: Node2D = script.new()
		n.position = Vector2(k) * cs
		n.items = chunks[k]
		add_child(n)

func _build_objects() -> void:
	for o in G.info.objects:
		var w := WorldObj.new()
		w.setup(o[0], int(o[3]) if o[0] != "mountain" else 0, float(o[3]) if o[0] == "mountain" else 1.0)
		w.position = Vector2(o[1], o[2])
		world.add_child(w)
		if w.kind in ["pine", "tree", "fruit", "bush", "rock", "log"]:
			G.resources.append(w)
	var fs := preload("res://scripts/fence.gd")
	for front in [false, true]:
		var f: Node2D = fs.new()
		f.front = front
		f.center = jail_pos
		f.position = jail_pos + Vector2(0, (1 if front else -1) * 74.0)
		world.add_child(f)
	var rs := preload("res://scripts/rabbit.gd")
	for i in 22:
		var r: Node2D = rs.new()
		r.position = G.random_land_near(island_center(), G.WORLD * 0.35, [2, 3])
		world.add_child(r)
		G.rabbits.append(r)

func add_structure(kind: String, pos: Vector2, owner) -> Structure:
	var s := Structure.new()
	s.kind = kind
	s.position = pos
	if owner:
		s.owner_agent = owner
		s.owner_name = owner.nick if kind == "house" else ""
		s.roof = Color.from_hsv(randf(), 0.55, 0.75)
	world.add_child(s)
	G.structures.append(s)
	return s

## d: name, shirt, photo, full, pers, ship, team (missing keys are random)
func spawn_agent(d: Dictionary) -> Agent:
	var a := Agent.new()
	a.id = G.next_id
	G.next_id += 1
	a.randomize_look()
	a.nick = d.get("name", "") if d.get("name", "") != "" else G.unused_name()
	if d.has("shirt"):
		a.shirt = d.shirt
	a.photo = d.get("photo")
	a.photo_full = d.get("full", false)
	a.pers = d.get("pers", Agent.PERS[randi() % Agent.PERS.size()])
	a.team = d.get("team", 0)
	a.ship = d.get("ship", randi() % 3)
	a.food = randf_range(55, 85)
	a.energy = randf_range(70, 95)
	a.joy = randf_range(50, 80)
	a.psych = randf_range(60, 90)
	world.add_child(a)
	var arr: Array = G.info.arrivals[randi() % G.info.arrivals.size()]
	var b: Node2D = preload("res://scripts/boat.gd").new()
	b.kind = a.ship
	world.add_child(b)
	b.arrive(Vector2(arr[0], arr[1]), Vector2(arr[2], arr[3]), a)
	return a

func send_away(a: Agent, shore: Vector2, dir: Vector2) -> void:
	var b: Node2D = preload("res://scripts/boat.gd").new()
	b.kind = 0
	world.add_child(b)
	var look := a.look()
	look.mode = ""
	look.moving = false
	b.depart(shore, dir, look)
	a.remove()

func kick(a: Agent) -> void:
	G.log_event("%s adadan çıkarıldı" % a.nick, Color("#ff9f43"))
	var best: Array = G.info.arrivals[0]
	for r in G.info.arrivals:
		if Vector2(r[0], r[1]).distance_to(a.position) < Vector2(best[0], best[1]).distance_to(a.position):
			best = r
	var b: Node2D = preload("res://scripts/boat.gd").new()
	b.kind = 1
	world.add_child(b)
	var look := a.look()
	look.mode = ""
	look.moving = false
	b.depart(Vector2(best[0], best[1]), Vector2(best[2], best[3]), look)
	a.remove()

func select(a: Agent) -> void:
	if selected and is_instance_valid(selected):
		selected.selected = false
	selected = a
	if a:
		a.selected = true
	ui.show_agent(a)

# ------------------------------------------------------------------ time
func _process(delta: float) -> void:
	var dt := delta * G.speed
	G.hours += dt * 24.0 / G.DAY_LEN
	if G.hours >= 24.0:
		G.hours -= 24.0
		G.day += 1
		G.log_event("Gün %d başladı" % G.day, Color("#9be7ff"))
		if G.agents.size() < 6:
			spawn_agent({})
	tint.color = _sky(G.hours)
	res_tick -= dt
	if res_tick <= 0.0:
		res_tick = 3.0
		for r in G.resources:
			r.tick(3.0)
	if follow and is_instance_valid(follow):
		cam.position = cam.position.lerp(follow.position + Vector2(0, -30), min(1.0, delta * 4.0))
	elif follow:
		follow = null
	cam.position = cam.position.clamp(Vector2.ZERO, Vector2(G.WORLD, G.WORLD))

func _sky(h: float) -> Color:
	var keys := [[0.0, Color(0.38, 0.42, 0.68)], [5.0, Color(0.42, 0.45, 0.70)], [6.5, Color(1.0, 0.82, 0.75)],
		[8.0, Color(1, 1, 1)], [18.5, Color(1, 1, 1)], [20.0, Color(1.0, 0.78, 0.62)], [21.5, Color(0.42, 0.45, 0.70)], [24.0, Color(0.38, 0.42, 0.68)]]
	for i in keys.size() - 1:
		if h >= keys[i][0] and h <= keys[i + 1][0]:
			var t: float = (h - keys[i][0]) / (keys[i + 1][0] - keys[i][0])
			return keys[i][1].lerp(keys[i + 1][1], t)
	return Color.WHITE

# ------------------------------------------------------------------ input
func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_GO_BACK_REQUEST or what == NOTIFICATION_WM_CLOSE_REQUEST:
		if not ui.back():
			get_tree().quit()

func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventScreenTouch:
		if e.pressed:
			touches[e.index] = e.position
			if touches.size() == 1:
				tap_start = e.position
				tap_ms = Time.get_ticks_msec()
				tap_moved = false
			elif touches.size() == 2:
				var v := touches.values()
				pinch_d = max(1.0, v[0].distance_to(v[1]))
				pinch_z = cam.zoom.x
				tap_moved = true
		else:
			if touches.size() == 1 and not tap_moved and Time.get_ticks_msec() - tap_ms < 450:
				_tap(e.position)
			touches.erase(e.index)
	elif e is InputEventScreenDrag:
		touches[e.index] = e.position
		if touches.size() == 1:
			if e.position.distance_to(tap_start) > 16:
				if not tap_moved:
					follow = null
				tap_moved = true
			if tap_moved:
				cam.position -= e.relative / cam.zoom.x
		elif touches.size() == 2:
			var v := touches.values()
			var d: float = v[0].distance_to(v[1])
			_set_zoom(pinch_z * d / pinch_d)
	elif e is InputEventMouseButton and e.pressed:
		if e.button_index == MOUSE_BUTTON_WHEEL_UP:
			_set_zoom(cam.zoom.x * 1.1)
		elif e.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			_set_zoom(cam.zoom.x / 1.1)

func _set_zoom(z: float) -> void:
	cam.zoom = Vector2.ONE * clampf(z, 0.25, 3.0)

func _tap(screen: Vector2) -> void:
	var wp: Vector2 = get_viewport().get_canvas_transform().affine_inverse() * screen
	var best: Agent = null
	var bd: float = 46.0 / minf(cam.zoom.x, 1.0)
	for a in G.agents:
		var d: float = (a.position + Vector2(0, -30)).distance_to(wp)
		if d < bd:
			bd = d
			best = a
	if pick_attacker:
		if best and best != pick_attacker and is_instance_valid(pick_attacker):
			pick_attacker.order("attack", best)
			G.log_event("%s, %s saldırmaya gidiyor" % [pick_attacker.nick, G.dat(best.nick)], Color("#ff6b6b"))
		pick_attacker = null
		ui.hint("")
		return
	select(best)
	if best:
		var vh := get_viewport().get_visible_rect().size.y
		cam.position = best.position + Vector2(0, vh * 0.22 / cam.zoom.x)
