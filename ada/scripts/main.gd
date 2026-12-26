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
var pick_goto: Agent = null
var pick_kill := false
var res_tick := 0.0

var touches := {}
var tap_start := Vector2.ZERO
var tap_ms := 0
var tap_moved := false
var pinch_d := 0.0
var pinch_z := 1.0

var args := {}
var deco_nodes: Array = []
var snow_layer: Sprite2D
var snow_layer2: Sprite2D
var vground: Sprite2D
var volcano: Node2D
var shake := 0.0
const CAM_MIN := Vector2(-2700, -100)
const CAM_MAX := Vector2(4900, 7400)
var deco_on := true
var save_t := 20.0
const SAVE := "user://ada_kayit.json"
const BOOT := "user://acilis.txt"
const OFF := "user://kapali.txt"         # Volkan Adası parts that crashed the first draw
const SUC := "user://suclu.txt"          # parts found to crash the phone
const TEST := "user://deneme.txt"        # part turned back on for this start
const PART_NAME := {"vzemin": "Volkan Adası zemini", "yanardağ": "yanardağ", "vnesne": "palmiye/ağaç/taşlar", "vsüs": "çiçek/süsler"}
const OFF_ORDER := ["vzemin", "yanardağ", "vnesne", "vsüs"]
const AFAIL := "user://atlas_hata2.txt"   # atlas crashes in a row; 2+ = draw without atlas
var safe_mode := false
var boot_msg := ""
var boot_ok_t := 8.0
var frames := 0

## Startup breadcrumbs: if the app dies while starting, the next start
## knows where it stopped and starts without the sprite atlas.
func boot(stage: String) -> void:
	print("BOOT %s %d ms" % [stage, Time.get_ticks_msec()])
	var f := FileAccess.open(BOOT, FileAccess.WRITE)
	if f:
		f.store_string(stage)
		f.close()

func _read_off() -> Array:
	if not FileAccess.file_exists(OFF):
		return []
	var t := FileAccess.get_file_as_string(OFF).strip_edges()
	return [] if t == "" else Array(t.split(","))

func _wr(path: String, v: String) -> void:
	var f := FileAccess.open(path, FileAccess.WRITE)
	if f:
		f.store_string(v)
		f.close()

func _rd(path: String) -> String:
	return FileAccess.get_file_as_string(path).strip_edges() if FileAccess.file_exists(path) else ""

## After a crash on start: turn off every Volkan Adası part at once so the game
## opens. Then on each good start turn one part back on to test it; if that
## start crashes, that part is the culprit and stays off.
func _crash_recovery(prev: String) -> void:
	var crashed := prev != "ok" and prev != ""
	var offl: Array = _read_off()
	var suc: Array = Array(_rd(SUC).split(",", false))
	var test := _rd(TEST)
	if crashed:
		boot_msg = "Oyun geçen sefer açılırken kapandı (aşama: %s)." % prev
		if prev in ["atlas", "çizim"]:
			_wr(AFAIL, str(int("0" + _rd(AFAIL)) + 1))
		if test != "":
			suc.append(test)
			offl.append(test)
			boot_msg += "\nSorunlu parça bulundu: " + PART_NAME.get(test, test)
		else:
			for o in OFF_ORDER:
				if not offl.has(o):
					offl.append(o)
		test = ""
	else:
		test = ""      # the part tested last time worked
		var cand := offl.filter(func(o): return not suc.has(o))
		if not cand.is_empty():
			test = cand[0]
			offl.erase(test)
			boot_msg = "Deneniyor: " + PART_NAME.get(test, test)
	_wr(OFF, ",".join(PackedStringArray(offl)))
	_wr(SUC, ",".join(PackedStringArray(suc)))
	_wr(TEST, test)

func _ready() -> void:
	G.main = self
	G.load_data()
	_crash_recovery(G.prev_boot)
	G.off = _read_off()
	if not G.off.is_empty():
		print("BOOT kapalı: ", G.off)
	if FileAccess.file_exists(AFAIL) and int(FileAccess.get_file_as_string(AFAIL)) >= 2:
		safe_mode = true
	boot("zemin")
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
	var voff := Vector2(G.vinfo.off[0], G.vinfo.off[1])
	vground = Sprite2D.new()
	if G.off.has("vzemin"):
		vground.texture = _coarse_vground()
		vground.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
	else:
		vground.texture = load("res://data/v_ground.png")
		vground.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	vground.centered = false
	vground.position = voff
	vground.scale = Vector2.ONE * (float(G.vinfo.size) / vground.texture.get_width())
	add_child(vground)
	jail_pos = Vector2(G.info.jail[0], G.info.jail[1])
	extra = preload("res://scripts/ground_extra.gd").new()
	extra.bridges = G.info.bridges
	extra.jail = jail_pos
	add_child(extra)
	boot("süs")
	_build_deco()
	boot("kar")
	snow_layer = Sprite2D.new()
	snow_layer.texture = load("res://data/snowmask.png")
	snow_layer.centered = false
	snow_layer.scale = Vector2.ONE * (G.WORLD / snow_layer.texture.get_width())
	snow_layer.modulate = Color(0.96, 0.98, 1.0, 0.0)
	snow_layer.visible = false
	add_child(snow_layer)
	snow_layer2 = Sprite2D.new()
	if not G.off.has("vzemin"):
		snow_layer2.texture = load("res://data/v_snowmask.png")
	snow_layer2.centered = false
	snow_layer2.position = voff
	if snow_layer2.texture:
		snow_layer2.scale = Vector2.ONE * (float(G.vinfo.size) / snow_layer2.texture.get_width())
	snow_layer2.modulate = Color(0.96, 0.98, 1.0, 0.0)
	snow_layer2.visible = false
	add_child(snow_layer2)
	world = Node2D.new()
	world.y_sort_enabled = true
	add_child(world)
	G.world = world
	boot("nesneler")
	_build_objects()
	boot("arayüz")
	tint = CanvasModulate.new()
	add_child(tint)
	cam = Camera2D.new()
	add_child(cam)
	cam.position = jail_pos + Vector2(0, 260)
	cam.zoom = Vector2.ONE * 1.1
	var wl := CanvasLayer.new()
	wl.layer = 5
	add_child(wl)
	wl.add_child(preload("res://scripts/weather.gd").new())
	ui = preload("res://scripts/ui.gd").new()
	add_child(ui)
	Spr.built.connect(_on_atlas)
	var use_atlas: bool = not args.has("noatlas") and not safe_mode
	if use_atlas:
		Spr.build()
	boot("kayıt")
	if args.has("new") or not FileAccess.file_exists(SAVE) or not load_game():
		_start_new()
	boot("atlas" if use_atlas else "oyun")
	if args.has("speed"):
		G.speed = float(args.speed)
	if args.has("zoom"):
		cam.zoom = Vector2.ONE * float(args.zoom)
	if args.has("at"):
		var p: PackedStringArray = args.at.split(",")
		cam.position = Vector2(float(p[0]), float(p[1]))
	if args.has("hour"):
		G.hours = float(args.hour)
	if args.has("weather"):
		G.weather = args.weather
		G.weather_t = 9999.0
		G.snow = 1.0 if G.weather == "Karlı" else 0.0
	if args.has("erupt"):
		G.erupt_next = float(args.erupt)
	if args.has("travel"):
		get_tree().create_timer(float(args.travel)).timeout.connect(func():
			for a in G.agents:
				if a.landed:
					a.order("travel")
					break)
	if args.has("leave"):
		get_tree().create_timer(20.0).timeout.connect(func(): if G.agents.size() > 0: G.agents[0].order("leave"))
	if args.has("teams"):
		get_tree().create_timer(12.0).timeout.connect(func():
			for i in G.agents.size():
				G.agents[i].team = 1 + i % 2
			if G.agents.size() > 0: G.agents[0].chief = true
			G.fix_chiefs())
	if args.has("war"):
		get_tree().create_timer(float(args.war)).timeout.connect(func():
			var c = G.chief_of(1)
			if c: G.start_war(c))
	if args.has("city"):
		get_tree().create_timer(10.0).timeout.connect(func():
			for i in int(args.city):
				var p := G.next_city_plot()
				if p == Vector2.INF: break
				var typ := G.next_city_type()
				if typ == "liman": p = G.port_site(0)
				var b := add_structure("city", p, null)
				b.note = typ
				G.clear_plot(p)
				b.progress = 1.0 if i < int(args.city) - 1 else 0.5
				if typ == "liman" and b.progress >= 1.0: G.open_ferry()
			if G.agents.size() > 0: G.mayor = G.agents[0].nick
			print("CITY at ", G.town, " n=", G.city_count())
			if not args.has("at"): cam.position = G.town + Vector2(0, -40))
	if args.has("season"):
		G.day = int(args.season) * G.SEASON_LEN + 1
	if args.has("3d"):
		get_tree().create_timer(float(args["3d"])).timeout.connect(func():
			open_3d()
			if args.has("wx"): G.weather = String(args.wx)
			if args.has("3dfollow") and G.agents.size() > 0:
				v3d.start_follow(G.agents[0])
				if args.has("3deyes"): v3d._set_eyes(true))
	if args.has("jailtest"):
		get_tree().create_timer(float(args.jailtest)).timeout.connect(func():
			for i in mini(3, G.agents.size()):
				G.agents[i].pers = "Deli"
				G.agents[i].order("jail")
				G.agents[i].jailed = 400.0)
	if args.has("oldtest"):
		get_tree().create_timer(2.0).timeout.connect(func():
			for i in G.agents.size():
				G.agents[i].age = 76.0 + i * 0.3)
	if args.has("quake"):
		get_tree().create_timer(float(args.quake)).timeout.connect(func(): G.earthquake(7.2))
	if args.has("goto"):
		get_tree().create_timer(9.0).timeout.connect(func():
			var a: Agent = G.agents[0]
			var tp := a.position
			for k in 30:
				var q := G.random_land_near(a.position, 300.0, [1, 2, 3, 5])
				if q.distance_to(a.position) > 200.0 and G.find_path(a.position, q).size() > 2:
					tp = q
					break
			a.order("goto", tp)
			cam.position = a.goal + Vector2(0, -60) if a.task == "goto" else a.position
			print("GOTO ", a.nick, " task=", a.task, " tile=", G.tile(a.goal), " path=", a.path.size(), " d=", a.position.distance_to(a.goal)))
	if args.has("fire"):
		get_tree().create_timer(float(args.fire)).timeout.connect(func():
			var l := G.structures.filter(func(s): return G.can_burn(s) and s.kind == "city")
			if l.size() > 0:
				G.ignite(l[0])
				cam.position = l[0].position + Vector2(0, -40))
	if args.has("fields"):
		get_tree().create_timer(11.0).timeout.connect(func():
			for i in mini(int(args.fields), G.agents.size()):
				var q := G.field_site(G.agents[i].position)
				if q == Vector2.INF: continue
				var f := add_structure("field", q, null)
				f.owner_name = G.agents[i].nick
				f.progress = 1.0 if i % 2 == 0 else 0.5
				G.clear_plot(q)
			print("FIELDS ", G.field_count()))
	if args.has("elect"):
		get_tree().create_timer(float(args.elect)).timeout.connect(func(): G.start_campaign())
	if args.has("renew"):
		get_tree().create_timer(float(args.renew)).timeout.connect(func():
			G.renew_resources()
			print("RENEW city=", G.city_count(), " res=", G.resource_counts()))
	if args.has("deplete"):
		get_tree().create_timer(15.0).timeout.connect(_debug_deplete)
	if args.has("shot"):
		_shot()
	get_tree().set_auto_accept_quit(false)
	RenderingServer.frame_pre_draw.connect(func(): boot("çiz:gpu"), CONNECT_ONE_SHOT)
	RenderingServer.frame_post_draw.connect(func(): boot("çiz:bitti"), CONNECT_ONE_SHOT)
	if not G.off.is_empty():
		boot_msg += "\nKapalı: " + ", ".join(PackedStringArray(G.off.map(func(o): return PART_NAME.get(o, o))))
	if boot_msg != "":
		ui.hint(boot_msg)
		get_tree().create_timer(9.0).timeout.connect(func(): ui.hint(""))

func _start_new() -> void:
	# first residents arrive by boat
	var n := int(args.get("people", "7"))
	for i in n:
		get_tree().create_timer(0.4 + i * 1.6).timeout.connect(func(): spawn_agent({}))

## One line per person into the log, so a crash report shows the state.
func _log_state() -> void:
	print("BOOT durum gün=%d saat=%.1f hava=%s kişi=%d yapı=%d" % [G.day, G.hours, G.weather, G.agents.size(), G.structures.size()])
	for a in G.agents:
		print("  %s %s %s (%d,%d) %s hp=%d yemek=%d su=%d" % [a.nick, a.pers, G.region_name(a.position), int(a.position.x), int(a.position.y), a.task, int(a.health), int(a.food), int(a.water)])

## Low-detail Volkan Adası ground made from the terrain grid (used if the
## real ground picture crashed the phone's graphics driver).
func _coarse_vground() -> ImageTexture:
	var r = G.regions[1]
	var n := 256
	var img := Image.create(n, n, false, Image.FORMAT_RGBA8)
	var cols := {0: Color("#3f9ee6"), 1: Color("#3b3638"), 2: Color("#6cbf4e"), 3: Color("#4a9a3c"), 4: Color("#5fb6e8"),
		5: Color("#c9b48a"), 6: Color("#8a8580"), 7: Color("#b5773f"), 8: Color("#5d524d"), 9: Color("#ff7a1a")}
	for j in n:
		for i in n:
			var ci := int(i * r.n / float(n))
			var cj := int(j * r.n / float(n))
			var t: int = r.terrain[cj * r.n + ci]
			img.set_pixel(i, j, cols.get(t, Color.MAGENTA))
	return ImageTexture.create_from_image(img)

func _on_atlas() -> void:
	boot("çizim")
	for c in world.get_children():
		if c is WorldObj:
			c.queue_redraw()
	for d in deco_nodes:
		d.queue_redraw()

func has_save() -> bool:
	return FileAccess.file_exists(SAVE)

func save_game() -> void:
	if args.has("shot") or args.has("nosave"):
		return
	var st := []
	G.structures = G.structures.filter(func(x): return is_instance_valid(x) and not x.is_queued_for_deletion())
	for x in G.structures:
		st.append({"k": x.kind, "x": x.position.x, "y": x.position.y, "p": x.progress, "f": x.fuel, "o": x.owner_name, "n": x.note, "r": x.roof.to_html(), "sk": x.stock, "tl": x.till, "fl": x.flour, "fi": x.fire, "bh": x.bhp})
	var ag := []
	for a in G.agents:
		ag.append(a.to_dict())
	var res := []
	for r in G.resources:
		res.append(r.amount)
	var hist := []
	for h in G.history:
		hist.append([h[0], h[1].to_html(), h[2], h[3]])
	var d := {"v": 1, "weather": G.weather, "weather_t": G.weather_t, "snow": G.snow, "erupt": G.erupt_next, "auto": G.auto_arrive, "mayor": G.mayor, "eln": G.elect_next, "camp": G.campaign_t, "cand": G.candidates, "req": G.req_type, "reqn": G.req_next, "war": G.war_t, "town": ([G.town.x, G.town.y] if G.town != Vector2.INF else []), "day": G.day, "hours": G.hours, "quake": G.quake_next, "next_id": G.next_id, "st": st, "ag": ag, "res": res,
		"hist": hist, "cam": [cam.position.x, cam.position.y, cam.zoom.x]}
	var f := FileAccess.open(SAVE + ".tmp", FileAccess.WRITE)
	if f == null:
		return
	f.store_string(JSON.stringify(d))
	f.close()
	DirAccess.rename_absolute(SAVE + ".tmp", SAVE)

func load_game() -> bool:
	var d = JSON.parse_string(FileAccess.get_file_as_string(SAVE))
	if typeof(d) != TYPE_DICTIONARY or not d.has("ag"):
		return false
	G.day = int(d.day)
	G.weather = d.get("weather", "Güneşli")
	G.weather_t = float(d.get("weather_t", 100.0))
	G.snow = float(d.get("snow", 0.0))
	G.erupt_next = float(d.get("erupt", 400.0))
	G.auto_arrive = bool(d.get("auto", true))
	G.mayor = str(d.get("mayor", ""))
	G.elect_next = float(d.get("eln", 900.0))
	G.campaign_t = float(d.get("camp", 0.0))
	G.candidates = d.get("cand", [])
	G.req_type = str(d.get("req", ""))
	G.req_next = float(d.get("reqn", 150.0))
	G.war_t = float(d.get("war", 0.0))
	var tw: Array = d.get("town", [])
	G.town = Vector2(tw[0], tw[1]) if tw.size() == 2 else Vector2.INF
	G.hours = float(d.hours)
	G.quake_next = float(d.get("quake", 1500.0))
	G.next_id = int(d.next_id)
	var res: Array = d.res
	for i in min(res.size(), G.resources.size()):
		G.resources[i].amount = int(res[i])
		G.resources[i].queue_redraw()
	for x in d.st:
		var s2 := add_structure(x.k, Vector2(x.x, x.y), null)
		s2.progress = x.p
		s2.fuel = x.f
		s2.owner_name = x.o
		s2.note = x.get("n", "")
		s2.stock = int(x.get("sk", 0))
		s2.till = int(x.get("tl", 0))
		s2.flour = int(x.get("fl", 0))
		s2.bhp = float(x.get("bh", 1.0))
		s2.fire = float(x.get("fi", 0.0))
		if s2.fire > 0.0: s2.set_process(true)
		if s2.bhp < 1.0: s2.refresh_look()
		s2.roof = Color(x.r)
		if s2.kind == "city":
			G.clear_plot(s2.position)
	for a in d.ag:
		var ag := Agent.new()
		world.add_child(ag)
		ag.from_dict(a)
	for x in G.structures:
		if x.kind == "fire" and x.fuel <= 0:
			x.fuel = 1.0
	G.history.clear()
	for h in d.hist:
		G.history.append([h[0], Color(h[1]), int(h[2]), h[3]])
	if d.has("cam"):
		cam.position = Vector2(d.cam[0], d.cam[1])
		cam.zoom = Vector2.ONE * float(d.cam[2])
	G.changed.emit()
	return true

func new_island() -> void:
	select(null)
	follow = null
	pick_attacker = null
	for a in G.agents.duplicate():
		a.queue_free()
	G.agents.clear()
	for x in G.structures:
		if is_instance_valid(x):
			x.queue_free()
	G.structures.clear()
	for c in world.get_children():
		if c is Agent or c.has_method("arrive"):
			c.queue_free()
	for r in G.resources:
		r.amount = r.max_amount
		r.queue_redraw()
	G.day = 1
	G.hours = 7.5
	G.weather = "Güneşli"
	G.weather_t = 200.0
	G.snow = 0.0
	G.erupt_next = 400.0
	G.history.clear()
	G.next_id = 1
	cam.position = jail_pos + Vector2(0, 260)
	_start_new()
	G.changed.emit()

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
	if args.has("vsel") and G.agents.size() > 0:
		var w: Agent = G.agents[0]
		w.position = G.random_land_near(volcano.position + Vector2(-250, 120), 60.0, [1, 2, 6])
		w.finish()
		select(w)
		cam.position = w.position + Vector2(0, 150)
		await get_tree().create_timer(0.5).timeout
		if args.has("throw"):
			cam.position = volcano.position + Vector2(-100, 0)
			select(null)
			w.order("volcano")
			await get_tree().create_timer(float(args.throw)).timeout
	if args.has("murder") and G.agents.size() > 2:
		var k: Agent = G.agents[0]
		var v: Agent = G.agents[1]
		v.position = k.position + Vector2(40, 0)
		cam.position = v.position + Vector2(0, 60)
		v._hidden_by(k)
		if args.murder == "find":
			await get_tree().create_timer(4.0).timeout
			var f: Agent = G.agents[1]
			f.position = k.position + Vector2(80, 20)
			await get_tree().create_timer(3.0).timeout
		else:
			await get_tree().create_timer(float(args.murder)).timeout
	if args.has("kill") and G.agents.size() > 1:
		var v: Agent = G.agents[0]
		cam.position = v.position + Vector2(0, -20)
		v.die("açlıktan öldü")
		await get_tree().create_timer(0.5).timeout
	if args.has("create"):
		ui.open_create()
		if args.has("girl"):
			ui.c_gender.selected = 2
			ui.c_preview.queue_redraw()
	if args.has("photo"):
		ui.c_mode.selected = int(args.get("full", "0"))
		ui._on_file(true, PackedStringArray([args.photo]))
	if args.has("log"):
		ui.open_log()
	await get_tree().create_timer(1.0).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(args.shot)
	print("SHOT ", args.shot)
	print("PERF fps=%d draws=%d prims=%d objs=%d" % [Performance.get_monitor(Performance.TIME_FPS), Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME), Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME), Performance.get_monitor(Performance.OBJECT_COUNT)])
	get_tree().quit()

func island_center(idx := 0) -> Vector2:
	if idx == 1:
		return Vector2(G.vinfo.center[0], G.vinfo.center[1])
	return Vector2(G.WORLD / 2, G.WORLD / 2)

## Jump the camera to the other island.
var v3d: Node = null

## "3D Ada": the 3D view is built when opened and freed when closed.
func open_3d() -> void:
	if v3d:
		return
	select(null)
	ui.hint("")
	world.visible = false   # the 2D world is hidden while 3D is open: less to draw
	v3d = preload("res://scripts/view3d.gd").new()
	add_child(v3d)

func close_3d() -> void:
	if v3d == null:
		return
	v3d.queue_free()
	v3d = null
	world.visible = true

func jump_island() -> void:
	follow = null
	var cur := G.region_at(cam.position)
	if cur == 1:
		cam.position = jail_pos + Vector2(0, 260)
	else:
		cam.position = island_center(1) + Vector2(0, -100)
	cam.zoom = Vector2.ONE * minf(cam.zoom.x, 0.6)

func _build_deco() -> void:
	var cs := 600.0
	var chunks := {}
	var vdeco := {}
	for d in (G.info.deco + ([] if G.off.has("vsüs") else G.vinfo.deco)):
		var k := Vector2i(int(d[1] / cs), int(d[2] / cs))
		if not chunks.has(k):
			chunks[k] = []
		chunks[k].append(d)
		if G.region_at(Vector2(d[1], d[2])) == 1:
			vdeco[k] = true
	var script := preload("res://scripts/deco.gd")
	for k in chunks:
		var n: Node2D = script.new()
		n.position = Vector2(k) * cs
		n.items = chunks[k]
		n.set_meta("v", vdeco.has(k))
		add_child(n)
		deco_nodes.append(n)

func _build_objects() -> void:
	for o in G.info.objects + ([] if G.off.has("vnesne") else G.vinfo.objects):
		if o[0] == "volcano":
			if G.off.has("yanardağ"):
				continue
			volcano = preload("res://scripts/volcano.gd").new()
			volcano.position = Vector2(o[1], o[2])
			world.add_child(volcano)
			continue
		var w := WorldObj.new()
		w.setup(o[0], int(o[3]) if o[0] != "mountain" else 0, float(o[3]) if o[0] == "mountain" else 1.0)
		w.position = Vector2(o[1], o[2])
		world.add_child(w)
		if w.kind in ["pine", "tree", "fruit", "bush", "rock", "log", "palm", "deadtree", "obsidian"]:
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
	for i in 8:
		var r: Node2D = rs.new()
		r.position = G.random_land_near(island_center(1), 900.0, [1, 2])
		world.add_child(r)
		G.rabbits.append(r)

## Debug: every tree gone, a few empty houses, everyone sent for wood.
func _debug_deplete() -> void:
	for r in G.resources:
		if r.is_wood():
			r.amount = 0
			r.queue_redraw()
	for i in 3:
		if i < G.agents.size():
			var h := add_structure("house", G.agents[i].position + Vector2(160, 40), null)
			h.progress = 1.0
	for a in G.agents:
		a.order("wood")
	print("DEPLETE houses=", G.structures.filter(func(s): return s.kind == "house" and s.owner_name == "").size())

func add_structure(kind: String, pos: Vector2, owner, lit := true) -> Structure:
	var s := Structure.new()
	s.kind = kind
	s.lit = lit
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
	a.gender = d.get("g", "f" if randf() < 0.5 else "m")
	a.randomize_look()
	a.nick = d.get("name", "") if d.get("name", "") != "" else G.unused_name(a.gender)
	if d.has("shirt"):
		a.shirt = d.shirt
	a.photo = d.get("photo")
	a.photo_full = d.get("full", false)
	a.pers = d.get("pers", Agent.PERS[randi() % Agent.PERS.size()])
	a.team = d.get("team", 0)
	if args.has("harsh"):
		a.food = 3.0
		a.health = 30.0
	if args.has("allpers") and not d.has("pers"):
		a.pers = args.allpers if randf() < 0.6 else "Agresif"
	a.ship = d.get("ship", randi() % 3)
	a.age = float(d.get("age", randf_range(18.0, 55.0)))
	a.food = randf_range(55, 85)
	a.energy = randf_range(70, 95)
	a.joy = randf_range(50, 80)
	a.psych = randf_range(60, 90)
	world.add_child(a)
	var isl: int = clampi(int(d.get("island", 0)), 0, G.regions.size() - 1)
	var arrs: Array = G.regions[isl].info.arrivals
	var arr: Array = arrs[randi() % arrs.size()]
	var b: Node2D = preload("res://scripts/boat.gd").new()
	b.kind = a.ship
	world.add_child(b)
	b.arrive(Vector2(arr[0], arr[1]), Vector2(arr[2], arr[3]), a)
	return a

func send_away(a: Agent, shore: Vector2, dir: Vector2, kind := 0) -> void:
	var b: Node2D = preload("res://scripts/boat.gd").new()
	b.kind = kind
	world.add_child(b)
	var look := a.look()
	look.mode = ""
	look.moving = false
	b.depart(shore, dir, look)
	a.remove()

## Take a person by boat to the other island.
func voyage(a: Agent, from_arr: Array, ferry := false) -> void:
	var there := 1 - maxi(0, G.region_at(a.position))
	var fp := Vector2(from_arr[0], from_arr[1])
	var dest: Array = G.regions[there].info.arrivals[0]
	for r in G.regions[there].info.arrivals:
		if Vector2(r[0], r[1]).distance_to(fp) < Vector2(dest[0], dest[1]).distance_to(fp):
			dest = r
	G.log_event("%s %s %s yola çıktı" % [a.nick, "feribotla" if ferry else "tekneyle", G.dat(G.regions[there].name)], Color("#9be7ff"))
	for o in G.agents:
		if o != a and typeof(o.tgt) == TYPE_OBJECT and o.tgt == a:
			o.finish()
	var b: Node2D = preload("res://scripts/boat.gd").new()
	b.kind = 1
	world.add_child(b)
	var look := a.look()
	look.mode = ""
	look.moving = false
	a.landed = false
	a.visible = false
	a.set_process(false)
	a.finish()
	a.activity = "Denizde, %s gidiyor" % G.dat(G.regions[there].name)
	var dp := Vector2(dest[0], dest[1])
	a.position = dp
	b.voyage(fp, Vector2(from_arr[2], from_arr[3]), dp, Vector2(dest[2], dest[3]), a, look)

func kick(a: Agent) -> void:
	G.log_event("%s adadan çıkarıldı" % a.nick, Color("#ff9f43"))
	var best: Array = G.nearest_arrival(a.position)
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
var chief_t := 2.0
var last_season := -1

## Season colours: autumn leaves, cold winter light, dry summer grass.
func _apply_season() -> void:
	var s := G.season()
	var leaf: Color = [Color(1, 1, 1), Color(1.08, 1.05, 0.85), Color(1.75, 0.92, 0.38), Color(0.9, 0.95, 1.05)][s]
	var grd: Color = [Color(1, 1, 1), Color(1.04, 1.02, 0.93), Color(1.07, 1.0, 0.88), Color(0.96, 0.98, 1.05)][s]
	for r in G.resources:
		if is_instance_valid(r) and r.kind in ["tree", "fruit", "bush", "reed"]:
			r.modulate = leaf
	ground.modulate = grd
	if vground: vground.modulate = grd
func _process(delta: float) -> void:
	if boot_ok_t > 0.0:
		frames += 1
		if frames <= 5 or frames % 30 == 0:
			boot("kare %d (%.1f sn)" % [frames, 8.0 - boot_ok_t])
		if frames == 1:
			_log_state()
	var dt := delta * G.speed
	G.war_tick(dt)
	G.quake_tick(dt, delta)
	if G.season() != last_season:
		if last_season >= 0:
			G.log_event(G.SEASON_MSG[G.season()], Color("#a5d6a7"))
		last_season = G.season()
		_apply_season()
	G.fire_tick(dt)
	G.mayor_tick(dt)
	chief_t -= delta
	if chief_t <= 0.0:
		chief_t = 1.0
		G.fix_chiefs()
	G.hours += dt * 24.0 / G.DAY_LEN
	if G.hours >= 24.0:
		G.hours -= 24.0
		G.day += 1
		G.log_event("Gün %d başladı" % G.day, Color("#9be7ff"))
		G.wear_resources()
		for tm in [1, 2]:   # a hot-headed president may start a war on their own
			var c = G.chief_of(tm)
			if c and c.pers in ["Agresif", "Deli"] and randf() < 0.2 and G.day > 2:
				G.start_war(c)
		if args.has("print"):
			_log_state()
			print("  malzeme ", G.resource_counts())
		if G.auto_arrive and G.agents.size() < 6:
			spawn_agent({})
	G.weather_t -= dt
	if G.weather_t <= 0.0:
		G.next_weather()
	var snow_floor := 0.3 if G.season() == 3 else 0.0   # winter frost stays on the ground
	if G.weather == "Karlı":
		G.snow = minf(1.0, G.snow + dt / (G.DAY_LEN * 0.08))
	else:
		G.snow = maxf(snow_floor, G.snow - dt / (G.DAY_LEN * (0.12 if G.weather == "Güneşli" else 0.3)))
	snow_layer.visible = G.snow > 0.01
	snow_layer.modulate.a = G.snow * 0.8
	snow_layer2.visible = snow_layer.visible
	snow_layer2.modulate.a = G.snow * 0.8
	var dim: float = {"Bulutlu": 0.9, "Yağmurlu": 0.78, "Fırtına": 0.66, "Karlı": 0.93}.get(G.weather, 1.0)
	tint.color = _sky(G.hours) * Color(dim, dim, dim * (1.04 if G.weather == "Karlı" else 1.0), 1.0)
	res_tick -= dt
	if res_tick <= 0.0:
		res_tick = 3.0
		for r in G.resources:
			r.tick(3.0)
	if follow and is_instance_valid(follow):
		cam.position = cam.position.lerp(follow.position + Vector2(0, -30), min(1.0, delta * 4.0))
	elif follow:
		follow = null
	cam.position = cam.position.clamp(CAM_MIN, CAM_MAX)
	if shake > 0.0:
		shake = maxf(0.0, shake - delta * 8.0)
		cam.offset = Vector2(randf_range(-1, 1), randf_range(-1, 1)) * shake / cam.zoom.x
	elif cam.offset != Vector2.ZERO:
		cam.offset = Vector2.ZERO
	var want := cam.zoom.x > 0.45
	if want != deco_on:
		deco_on = want
		for n in deco_nodes:
			n.visible = want
	if boot_ok_t > 0.0:
		boot_ok_t -= delta
		if boot_ok_t <= 0.0:
			boot("ok")
			if Spr.ok and FileAccess.file_exists(AFAIL):
				DirAccess.remove_absolute(AFAIL)
	save_t -= delta
	if save_t <= 0.0:
		save_t = 20.0
		save_game()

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
	if what in [NOTIFICATION_APPLICATION_PAUSED, NOTIFICATION_APPLICATION_FOCUS_OUT, NOTIFICATION_WM_CLOSE_REQUEST, NOTIFICATION_WM_GO_BACK_REQUEST, NOTIFICATION_EXIT_TREE]:
		if boot_ok_t > 0.0 and Spr.ok == (not safe_mode and not args.has("noatlas")):
			boot_ok_t = 0.0
			boot("ok")
	if what == NOTIFICATION_APPLICATION_PAUSED or what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		if is_node_ready():
			save_game()
	if what == NOTIFICATION_WM_GO_BACK_REQUEST or what == NOTIFICATION_WM_CLOSE_REQUEST:
		if what == NOTIFICATION_WM_CLOSE_REQUEST or not ui.back():
			save_game()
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
		if not a.visible:
			continue
		var d: float = (a.position + Vector2(0, -30)).distance_to(wp)
		if d < bd:
			bd = d
			best = a
	if pick_goto:
		var who := pick_goto
		pick_goto = null
		ui.hint("")
		if is_instance_valid(who) and who.landed:
			var p := wp
			if not G.walkable(p):
				p = G.random_land_near(wp, 140.0, [1, 2, 3, 5, 6, 7])
			if not G.walkable(p) or G.region_at(p) < 0:
				who.say("Oraya gidemem!", 1.5)
			else:
				who.order("goto", p)
		return
	if pick_attacker:
		if best and best != pick_attacker and is_instance_valid(pick_attacker):
			pick_attacker.order("kill" if pick_kill else "attack", best)
			if pick_kill:
				G.log_event("%s, %s öldürmeye gidiyor!" % [pick_attacker.nick, G.acc(best.nick)], Color("#ff4d4d"))
			else:
				G.log_event("%s, %s saldırmaya gidiyor" % [pick_attacker.nick, G.dat(best.nick)], Color("#ff6b6b"))
		pick_attacker = null
		ui.hint("")
		return
	select(best)
	if best:
		var vh := get_viewport().get_visible_rect().size.y
		cam.position = best.position + Vector2(0, vh * 0.22 / cam.zoom.x)
