class_name Agent
extends Node2D
## One island resident with needs, a personality and a simple brain.

const PERS := ["Sakin", "Sosyal", "Agresif", "Çalışkan", "Tembel", "Korkak", "Deli", "Avcı", "Uyurgezer", "Hırsız", "Doktor", "Şakacı"]
const TEAMS := ["Takımsız", "Mavi", "Beyaz"]
const TEAM_COL := [Color(0, 0, 0, 0), Color("#2f7df6"), Color("#ffffff")]
const SHIPS := ["Sal", "Kayık", "Yat"]
const JAIL_TIME := 150.0

var id := 0
var nick := "Kişi"
var shirt := Color.WHITE
var pants := Color("#2f3a55")
var skin := Color("#f1c27d")
var hair := Color("#3b2a1e")
var hair_style := 0
var gender := "m"
var beard := false
var pers := "Sakin"
var team := 0
var chief := false   # team president
var ship := 0
var photo: Texture2D = null
var photo_full := false

var health := 100.0
var food := 80.0
var water := 85.0
var energy := 90.0
var joy := 70.0
var psych := 80.0
var temp := 55.0

var wood := 0
var stone := 0
var meat := 0
var house: Structure = null
var aff := {}
var landed := false

var task := ""
var phase := ""
var activity := "Adaya geliyor"
var tgt = null
var goal := Vector2.ZERO
var path := PackedVector2Array()
var timer := 0.0
var tick := 0.0
var think := 0.0
var ordered := false
var jailed := 0.0
var walk_phase := 0.0
var moving := false
var running := false
var facing := 1.0
var mode := ""
var speech := ""
var speech_t := 0.0
var selected := false
var hit_t := 0.0
var lonely := 0.0
var stuck := 0.0
var last_pos := Vector2.ZERO
var fight_cd := 0.0
var sleepwalking := false
var steal_cd := 0.0
var snow_cd := 0.0
var sick := 0.0
var leave_goal := false
var travel_goal := false
var burnt := 0.0
var warned := false
var cause := ""
var fight_logged := false
var dead := false
var kill_mode := false   # this fight goes on until the other one is dead
var murder_arrest := false
var police := false
var wheat := 0
var crime := ""         # what the police want them for ("" = clean)
var wanted := false     # murder found out while at sea
var age := 25.0         # years; one year = one full cycle of seasons

func _ready() -> void:
	visible = false
	set_process(false)

func randomize_look() -> void:
	var skins := [Color("#f1c27d"), Color("#e0ac69"), Color("#c68642"), Color("#8d5524"), Color("#ffdbac")]
	var hairs := [Color("#2b1d14"), Color("#4a3123"), Color("#7a4b2a"), Color("#d6b25e"), Color("#151515"), Color("#a33b20")]
	var pantss := [Color("#2f3a55"), Color("#3b3b3b"), Color("#5a4632"), Color("#1f4e79"), Color("#2e5d3a")]
	skin = skins[randi() % skins.size()]
	hair = hairs[randi() % hairs.size()]
	pants = pantss[randi() % pantss.size()]
	shirt = Color.from_hsv(randf(), randf_range(0.45, 0.8), randf_range(0.6, 0.95))
	set_gender(gender)

func set_gender(g: String) -> void:
	gender = g
	if g == "f":
		hair_style = [1, 3, 4][randi() % 3]
		beard = false
	else:
		hair_style = [0, 2, 5][randi() % 3]
		beard = randf() < 0.3

func look() -> Dictionary:
	return {"zz": sleepwalking, "g": gender, "beard": beard, "shirt": shirt, "pants": pants, "skin": skin, "hair": hair_now(), "hs": hair_style,
		"photo": photo, "full": photo_full, "phase": walk_phase, "moving": moving, "facing": facing, "mode": mode}

func land(p: Vector2) -> void:
	position = p
	last_pos = p
	visible = true
	landed = true
	set_process(true)
	if not G.agents.has(self):
		G.agents.append(self)
	for o in G.agents:
		if o == self:
			continue
		var base := 0.0
		if team != 0 and o.team == team:
			base = 40.0
		elif team != 0 and o.team != 0:
			base = -15.0
		aff[o.id] = base + randf_range(-5, 5)
		o.aff[id] = base + randf_range(-5, 5)
	G.log_event("%s adaya geldi (%s)" % [nick, pers], Color("#9be7ff"))
	say(G.say_line("hello"))
	G.changed.emit()
	finish()

# ------------------------------------------------------------------ main loop
func _process(delta: float) -> void:
	if dead:
		return
	var dt := delta * G.speed
	_stats(dt)
	if dead:
		return
	speech_t -= dt
	hit_t = max(0.0, hit_t - delta)
	fight_cd -= dt
	if health <= 0.0:
		die(cause if cause != "" else "hayatını kaybetti")
		return
	think -= dt
	if think <= 0.0:
		think = 1.0 + randf()
		_emergency()
		if task == "":
			decide()
	_run(dt)
	queue_redraw()

func _stats(dt: float) -> void:
	var sleeping := mode == "sleep"
	food -= dt * 0.42 * (0.5 if sleeping else 1.0) * (1.6 if running else 1.0)
	water -= dt * 0.36 * (0.5 if sleeping else 1.0) * (1.4 if running else 1.0) * (1.0 + maxf(0.0, temp - 65.0) / 40.0)
	if G.rainy() and not _sheltered() and not sleeping:
		water += dt * 0.7   # drinking rain water
	if food < 20.0:
		energy -= dt * 0.12
		joy -= dt * 0.06
	if water < 15.0:
		energy -= dt * 0.1
		joy -= dt * 0.05
	if sleeping:
		energy += dt * 1.3
	else:
		energy -= dt * (0.32 if running else 0.16)
	var target := 30.0 if G.is_night() else 62.0
	var shel := _sheltered()
	if not shel:
		target += G.temp_offset()
		if G.rainy():
			joy -= dt * 0.04
	if G.region_at(position) == 1:
		target += 6.0
		if G.main.volcano and position.distance_to(G.main.volcano.position) < 700.0:
			target += 8.0
	if mode == "swim" or G.is_water(position):
		target = 18.0 + minf(0.0, G.temp_offset())
	if _near_fire(110.0) or (shel and house and house.done() and position.distance_to(house.position) < 80):
		target = 68.0
	steal_cd -= dt
	snow_cd -= dt
	temp += (target - temp) * 0.012 * dt
	joy -= dt * 0.05
	lonely += dt
	if lonely > 120.0:
		joy -= dt * 0.08
	psych += (joy - psych) * 0.004 * dt
	# ---- aging
	var old_y := int(age)
	age += dt / (G.DAY_LEN * G.SEASON_LEN * 4.0)
	if int(age) > old_y and landed:
		G.log_event("%s %d yaşına girdi! İyi ki doğdun!" % [nick, int(age)], Color("#f8bbd0"))
		joy += 10.0
		if randf() < 0.5: say("Bugün doğum günüm!", 2.5)
		if int(age) == 65:
			G.log_event("%s artık yaşlandı, saçları ağardı ve yavaş yürüyor" % nick, Color("#e0e0e0"))
	if age >= 72.0 and landed and jailed <= 0.0 and randf() < (age - 70.0) * 0.012 / G.DAY_LEN * dt:
		die("%d yaşında yaşlılıktan hayatını kaybetti" % int(age))
		return
	if age >= 65.0:
		energy -= dt * 0.04
	if jailed > 0.0:
		psych -= dt * 0.05
		jailed -= dt
		if jailed > 20.0 and landed and task == "jail" and randf() < _escape_rate() * dt:
			_escape()
		elif jailed <= 0.0:
			jailed = 0.0
			G.log_event("%s hapisten çıktı" % nick, Color("#ffd54a"))
			say(G.say_line("free"))
			finish()
	# sickness: catching cold, starving bodies get ill more easily
	if sick <= 0.0 and jailed <= 0.0:
		var p := 0.00025
		if G.rainy() and not shel: p += 0.0015
		if temp < 25.0: p += 0.002
		if food < 20.0: p += 0.0015
		if health < 50.0: p += 0.001
		if randf() < p * dt:
			sick = randf_range(150.0, 320.0)
			say("Hapşu! Hastalandım...")
			G.log_event("%s hastalandı" % nick, Color("#c5e1a5"))
	var dmg := 0.0
	cause = ""
	if G.is_lava(position):
		dmg += 2.5
		burnt = 2.0
		if randf() < 0.02: say("Ayağım yanıyor!", 1.2)
	if burnt > 0.0:
		burnt -= dt
		cause = "yanardağda yanarak öldü"
	if food <= 0.0:
		dmg += 0.9
		cause = "açlıktan öldü"
	if water <= 0.0:
		dmg += 0.75
		cause = "susuzluktan öldü"
	if temp < 14.0:
		dmg += 0.35
		cause = "soğuktan donarak öldü"
	elif temp > 90.0:
		dmg += 0.3
		cause = "sıcaktan bayılıp öldü"
	if energy <= 0.0:
		dmg += 0.2
		if cause == "": cause = "yorgunluktan öldü"
	if sick > 0.0:
		sick -= dt * (2.0 if mode == "sleep" else 1.0)
		dmg += 0.18
		energy -= dt * 0.1
		joy -= dt * 0.05
		if cause == "": cause = "hastalıktan öldü"
		if sick <= 0.0:
			sick = 0.0
			G.log_event("%s iyileşti" % nick, Color("#b9fbc0"))
	if dmg > 0.0:
		health -= dmg * dt
	elif food > 30.0 and water > 30.0 and energy > 20.0:
		health += dt * 0.1
	if health < 25.0 and not warned:
		warned = true
		G.log_event("%s çok kötü durumda!" % nick, Color("#ff8a80"))
		say("Çok kötüyüm... yardım edin!")
	elif health > 50.0:
		warned = false
	water = clampf(water, 0, 100)
	food = clampf(food, 0, 100); energy = clampf(energy, 0, 100); joy = clampf(joy, 0, 100)
	psych = clampf(psych, 0, 100); temp = clampf(temp, 0, 100); health = clampf(health, 0, 100)

func _sheltered() -> bool:
	return house != null and is_instance_valid(house) and house.done() and position.distance_to(house.position) < 80.0

func _near_fire(r: float) -> bool:
	for s in G.structures:
		if s.kind == "fire" and s.burning() and s.position.distance_to(position) < r:
			return true
	return false

func _emergency() -> void:
	if ordered or task in ["fight", "flee", "chat", "jail", "knocked", "firefight", "travel"] or jailed > 0.0 or not landed:
		return
	if mode == "sleep":
		return
	var bz = G.burning_near(position, 1500.0)
	if bz:
		if pers == "Korkak":
			if randf() < 0.2: say("Yangın var! Kaçın!", 1.5)
		elif health > 30.0:
			task = ""
			_start_firefight(bz)
			return
	if G.is_night() and energy < 12.0:
		start_sleep()
	elif water < 15.0 and water < food and task != "drink":
		task = ""
		_do_drink()
	elif food < 12.0 and task != "eat" and task != "hunt" and task != "eat_inv":
		task = ""
		_do_eat()

# ------------------------------------------------------------------ deciding
func decide() -> void:
	if jailed > 0.0:
		begin("jail", null, G.main.jail_pos + Vector2(randf_range(-80, 80), randf_range(-40, 40)), "Hapiste")
		return
	if police and health > 30.0 and landed:
		var c = _find_criminal()
		if c:
			begin("arrest", c, c.position, "%s peşinde" % c.nick)
			running = true
			if randf() < 0.5: say(["Dur! Polis!", "Kaçamazsın %s!" % c.nick, "Teslim ol!"][randi() % 3], 2.0)
			return
	if (sick > 0.0 or health < 45.0) and landed and not G.is_night() or (sick > 0.0 and health < 30.0):
		var hs = G.hospital_near(position)
		if hs and randf() < 0.7:
			begin("hospital", hs, hs.position + Vector2(randf_range(-30, 30), 28), "Hastaneye gidiyor")
			return
	if G.war_t > 0.0 and team != 0 and health > 35.0 and landed:
		var e = war_enemy()
		if e:
			start_fight(e)
			activity = "Savaşta: %s ile dövüşüyor" % e.nick
			if randf() < 0.4: say(["%s için!" % TEAMS[team], "Saldırın!", "Geri çekilmek yok!", "Bu ada bizim!"][randi() % 4])
			return
	if leave_goal and food > 20.0 and temp > 20.0 and health > 20.0:
		_do_raft()
		return
	if travel_goal and food > 20.0 and temp > 20.0 and health > 20.0:
		_do_travel()
		return
	var night := G.is_night()
	var opts := []
	if food < 70.0:
		opts.append([pow((100.0 - food) / 100.0, 1.2) * 1.7, "eat"])
	if water < 65.0:
		opts.append([pow((100.0 - water) / 100.0, 1.2) * 1.9, "drink"])
	if night:
		opts.append([0.55 + (100.0 - energy) / 100.0 * 1.2, "sleep"])
	elif energy < 25.0:
		opts.append([1.1, "sleep"])
	if temp < 36.0:
		opts.append([(36.0 - temp) / 36.0 * 1.6 + 0.35, "warm"])
	if temp > 76.0:
		opts.append([(temp - 76.0) / 24.0 * 1.4 + 0.25, "swim"])
	var work: float = {"Çalışkan": 1.0, "Tembel": 0.25}.get(pers, 0.6)
	if house == null or not house.done():
		opts.append([(0.1 if night else 0.75) * work, "house"])
	elif wood < 4:
		opts.append([0.25 * work, "wood"])
	if house and house.done() and G.region_at(position) == 0 and not night:
		var unfinished = G.nearest(G.structures, position, 5000.0, func(s): return s.kind == "city" and not s.done())
		opts.append([((1.0 if unfinished else 0.7) + (0.5 if wood >= G.CITY_COST else 0.0) + (1.1 if G.req_type != "" else 0.0)) * work, "city"])
	var mine = G.shop_of(self)
	if mine and G.region_at(mine.position) == G.region_at(position) and not night:
		opts.append([(1.3 if mine.stock < 3 else (0.6 if mine.stock < G.SHOP_MAX or mine.till >= 4 else 0.1)) * maxf(work, 0.5), "shopwork"])
	elif mine == null and G.region_at(position) == 0 and randf() < 0.3:
		for s in G.structures:
			if G.is_shop(s) and G.shop_owner(s) == null and G.region_at(s.position) == 0:
				opts.append([0.6, "takeshop"])
				break
	if wood >= 2 and not night:
		var dm = G.damaged_near(position)
		if dm:
			opts.append([(1.1 if dm == house else 0.7) * maxf(work, 0.5), "repair"])
	var fld = G.field_of(self)
	if fld and fld.progress >= 1.0 and G.region_at(fld.position) == G.region_at(position):
		opts.append([1.25, "harvest"])
	elif fld == null and house and house.done() and G.region_at(position) == 0 and not night and G.field_count() < maxi(3, G.agents.size() / 2):
		opts.append([(1.0 if wood >= 2 else 0.45) * maxf(work, 0.5) + (0.5 if G.bakery_near(position) else 0.0), "plantfield"])
	if wheat >= 2 and G.bakery_near(position):
		opts.append([1.1, "sellwheat"])
	if G.campaign_t > 0.0 and nick in G.candidates and not night and G.town != Vector2.INF:
		opts.append([1.6, "campaign"])
	if police and not night and G.town != Vector2.INF and G.region_at(position) == 0:
		opts.append([0.5, "patrol"])
	var soc: float = {"Sosyal": 1.25, "Şakacı": 1.35, "Korkak": 0.4, "Sakin": 0.75}.get(pers, 0.6)
	opts.append([(100.0 - joy) / 100.0 * soc + 0.12, "talk"])
	var enemy = _find_enemy()
	if enemy:
		var ag: float = {"Agresif": 1.1, "Deli": 0.95, "Korkak": 0.05}.get(pers, 0.3)
		opts.append([ag + (100.0 - psych) / 220.0, "fight"])
	if psych < 12.0 and G.day >= 2 and pers != "Tembel":
		opts.append([0.95, "raft"])
	opts.append([0.12 + 0.2 * randf(), "swim_fun"])
	opts.append([0.3, "wander"])
	if not night and food > 50.0 and energy > 50.0 and G.day >= 2 and randf() < 0.04 and not (nick in G.candidates or nick == G.mayor or police):
		opts.append([{"Deli": 0.6, "Avcı": 0.5, "Sosyal": 0.45}.get(pers, 0.35), "travel"])
	if pers in ["Agresif", "Deli"] or food < 40.0:
		opts.append([0.22, "hunt"])
	if health < 35.0 or sick > 0.0:
		opts.append([0.7 + (35.0 - minf(health, 35.0)) / 35.0, "sleep"])
	if G.rainy() and house and house.done() and not _sheltered():
		opts.append([0.85, "shelter"])
	if G.weather == "Karlı" and not night and G.snow > 0.3 and snow_cd <= 0.0 and G.structures.filter(func(x): return x.kind == "snowman").size() < 8:
		opts.append([{"Şakacı": 0.75, "Sosyal": 0.6, "Deli": 0.6}.get(pers, 0.3), "snowman"])
	var other = null
	match pers:
		"Avcı":
			opts.append([0.5 + (0.4 if meat < 3 else 0.0), "hunt"])
			if meat >= 2:
				other = G.nearest(G.agents, position, 700.0, func(a): return a != self and a.landed and a.food < 40.0 and a.jailed <= 0.0)
				if other: opts.append([0.95, "give"])
		"Hırsız":
			if steal_cd <= 0.0:
				other = G.nearest(G.agents, position, 800.0, func(a): return a != self and a.landed and a.jailed <= 0.0 and (a.wood >= 3 or a.stone >= 2 or a.meat >= 1))
				if other: opts.append([0.65 + (0.3 if other.mode == "sleep" else 0.0), "steal"])
		"Doktor":
			other = G.nearest(G.agents, position, 1000.0, func(a): return a != self and a.landed and (a.health < 60.0 or a.sick > 0.0) and a.jailed <= 0.0)
			if other: opts.append([1.3, "heal"])
	var best := ""
	var bs := -1.0
	for o in opts:
		var s: float = o[0] * randf_range(0.8, 1.2)
		if s > bs:
			bs = s
			best = o[1]
	match best:
		"eat": _do_eat()
		"drink": _do_drink()
		"sleep": start_sleep()
		"warm": _do_warm()
		"swim", "swim_fun": _do_swim()
		"house": _do_house()
		"city": _do_city()
		"shopwork": _do_shopwork()
		"takeshop": _take_shop()
		"harvest":
			var f2 = G.field_of(self)
			if f2: begin("field", f2, f2.position + Vector2(randf_range(-40, 40), 20), "Hasada gidiyor")
		"plantfield": _do_plant()
		"repair":
			var dm2 = G.damaged_near(position)
			if dm2:
				begin("repair", dm2, dm2.position + Vector2(randf_range(-35, 35), 26), "Hasarlı binayı onarmaya gidiyor")
		"sellwheat":
			var bk = G.bakery_near(position)
			if bk: begin("sellwheat", bk, bk.position + Vector2(randf_range(-25, 25), 26), "Fırına buğday götürüyor")
		"campaign":
			begin("campaign", null, G.town + Vector2(randf_range(-160, 160), randf_range(60, 160)), "Miting yapmaya gidiyor")
		"patrol":
			begin("wander", null, G.town + Vector2(randf_range(-450, 450), randf_range(-400, 400)), "Devriye geziyor")
		"wood": _do_gather("wood")
		"talk": _do_talk()
		"fight": start_fight(enemy)
		"raft": _do_raft()
		"travel":
			travel_goal = true
			_do_travel()
		"hunt": _do_hunt()
		"shelter":
			begin("rest", null, house.position + Vector2(randf_range(-20, 20), 18), "Yağmurdan kaçıp evine gidiyor")
			timer = 25.0
			if randf() < 0.5: say(G.say_line("rain"))
		"snowman":
			begin("snowman", null, G.random_land_near(position, 200.0, [2, 3, 1]), "Kardan adam yapmaya gidiyor")
			if randf() < 0.5: say(G.say_line("snow"))
		"give":
			begin("give", other, other.position, "%s için et götürüyor" % other.nick)
		"steal":
			begin("steal", other, other.position, "Sinsice dolaşıyor")
		"heal":
			begin("heal", other, other.position, "%s tedavi etmeye gidiyor" % G.acc(other.nick))
			running = true
		_: _do_wander()

func _find_enemy():
	var best = null
	var bv := -35.0
	for o in G.agents:
		if o == self or not o.landed or o.jailed > 0.0 or fight_cd > 0.0 or o.health < 25.0:
			continue
		var d: float = o.position.distance_to(position)
		if d > 500.0 or G.region_at(o.position) != G.region_at(position):
			continue
		var a: float = aff.get(o.id, 0.0)
		if pers == "Deli" and d < 220.0 and randf() < 0.08:
			return o
		if a < bv:
			bv = a
			best = o
	return best

func begin(t: String, target, pos: Vector2, act: String) -> void:
	if t != "jail" and G.region_at(pos) != G.region_at(position) and G.region_at(position) >= 0:
		pos = G.random_land_near(position, 200.0)
	task = t
	tgt = target
	phase = "go"
	activity = act
	goal = pos
	path = G.find_path(position, pos)
	running = false
	mode = ""
	stuck = 0.0

func finish() -> void:
	task = ""
	phase = ""
	tgt = null
	ordered = false
	running = false
	moving = false
	path = PackedVector2Array()
	if mode == "sleep" or mode == "swim":
		mode = ""
	if jailed <= 0.0:
		activity = "Düşünüyor"

func say(text: String, t := 3.0) -> void:
	speech = text
	speech_t = t

# ------------------------------------------------------------------ actions
func _do_eat() -> void:
	if meat > 0:
		begin("eat_inv", null, position, "Avladığını yiyor")
		phase = "act"
		timer = 2.5
		return
	var sh = G.shop_for(self, ["firin", "pazar"])
	var f = G.nearest(G.resources, position, 1600.0, func(o): return o.is_food())
	if sh and (f == null or f.position.distance_to(position) > sh.position.distance_to(position) * 0.7 or randf() < 0.45):
		_go_buy(sh)
		return
	if f:
		begin("eat", f, f.position + Vector2(randf_range(-14, 14), 10), "Meyve yemeye gidiyor")
		if food < 35.0: say(G.say_line("hungry"))
	else:
		_do_hunt()

func _do_drink() -> void:
	var w := G.nearest_water(position)
	var sh = G.shop_for(self, ["dukkan"])
	if sh and (w == Vector2.INF or w.distance_to(position) > sh.position.distance_to(position) * 0.8 or randf() < 0.3):
		_go_buy(sh)
		return
	if w == Vector2.INF:
		say("Burada içecek su yok!")
		_do_eat()
		return
	begin("drink", null, w, "Su içmeye gidiyor")
	if water < 30.0: say(["Çok susadım!", "Su... su lazım.", "Boğazım kurudu!"][randi() % 3])

func _find_criminal():
	var best = null
	var bd := 3000.0
	for o in G.agents:
		if o == self or o.crime == "" or o.jailed > 0.0 or not o.landed or o.task == "travel":
			continue
		if G.region_at(o.position) != G.region_at(position):
			continue
		var d: float = o.position.distance_to(position)
		if d < bd:
			bd = d
			best = o
	return best

## Taken to jail by a police officer.
func police_arrest(by) -> void:
	var what := crime
	crime = ""
	finish()
	murder_arrest = true
	order("jail")
	murder_arrest = false
	if what == "cinayet":
		jailed = JAIL_TIME * 2.0
	elif what == "kaçak":
		jailed = JAIL_TIME * 1.6
		say("Bir dahakine kaçarım!", 2.5)
	elif what == "kavga":
		jailed = JAIL_TIME * 0.6
	G.log_event("Polis %s, %s tutukladı (%s)" % [by.nick, G.acc(nick), what], Color("#90caf9"))
	by.say("Tutuklusun!", 2.0)
	by.joy += 6.0

func _do_plant() -> void:
	if wood < 2:
		_do_gather("wood")
		activity = "Tarla çiti için odun topluyor"
		return
	var q := G.field_site(house.position if house and is_instance_valid(house) else position)
	if q == Vector2.INF:
		_do_wander(); return
	var f = G.main.add_structure("field", q, null)
	f.owner_name = nick
	f.progress = 0.0
	G.clear_plot(q)
	wood -= 2
	G.log_event("%s tarla açıp buğday ekti" % nick, Color("#e8c547"))
	begin("field", f, q + Vector2(randf_range(-40, 40), 20), "Buğday ekiyor")

func _start_firefight(s) -> void:
	var w := G.nearest_water(s.position)
	if w == Vector2.INF:
		return
	begin("firefight", s, w, "Yangın için su almaya koşuyor")
	running = true
	set_meta("bucket", false)
	if randf() < 0.5: say(["Yangın var! Su getirin!", "Kovaları alın!", "Çabuk, söndürelim!"][randi() % 3], 1.8)

func _go_buy(sh) -> void:
	begin("buy", sh, sh.position + Vector2(randf_range(-25, 25), 26), "%s %s almaya gidiyor" % [G.shop_from(sh), G.SHOP_ITEM[sh.note]])

func _take_shop() -> void:
	for s in G.structures:
		if G.is_shop(s) and G.shop_owner(s) == null and G.region_at(s.position) == G.region_at(position):
			s.owner_name = nick
			s.owner_agent = self
			s.queue_redraw()
			G.log_event("%s sahipsiz %s devraldı" % [nick, {"firin": "fırını", "pazar": "pazar tezgahını", "dukkan": "dükkanı"}[s.note]], Color("#ffcc80"))
			_do_shopwork()
			return
	_do_wander()

func _owns_unfinished_shop() -> bool:
	for s in G.structures:
		if is_instance_valid(s) and s.kind == "city" and not s.done() and s.owner_name == nick:
			return true
	return false

## Shop owner: restock the shelf and take the wood from the till.
func _do_shopwork() -> void:
	var sh = G.shop_of(self)
	if sh == null or G.region_at(sh.position) != G.region_at(position):
		_do_wander(); return
	if sh.note == "pazar" and sh.stock < 3:
		var f = G.nearest(G.resources, position, 2500.0, func(o): return o.is_food())
		if f and not has_meta("picked"):
			begin("pick", f, f.position + Vector2(randf_range(-14, 14), 10), "Pazar için elma topluyor")
			return
	begin("shopwork", sh, sh.position + Vector2(randf_range(-20, 20), 24), {"firin": "Fırınında", "pazar": "Pazarında", "dukkan": "Dükkanında"}[sh.note] + " çalışıyor")

func _do_hunt() -> void:
	var r = G.nearest(G.rabbits, position, 900.0, func(o): return o.alive)
	if r:
		begin("hunt", r, r.position, "Avlanıyor")
		running = true
		say(G.say_line("hunt"))
	else:
		_do_wander()

func start_sleep() -> void:
	if house and house.done():
		begin("sleep", null, house.position + Vector2(randf_range(-20, 20), 16), "Evine uyumaya gidiyor")
	else:
		var f = G.nearest(G.structures, position, 600.0, func(o): return o.burning())
		var p: Vector2 = f.position + Vector2(randf_range(-40, 40), randf_range(16, 34)) if f else position
		begin("sleep", null, p, "Uyumaya gidiyor")

func _do_warm() -> void:
	say(G.say_line("cold"))
	if house and house.done():
		if G.is_night():
			start_sleep()
		else:
			begin("rest", null, house.position + Vector2(0, 18), "Evinde ısınıyor")
			timer = 15.0
		return
	var f = G.nearest(G.structures, position, 700.0, func(o): return o.burning())
	if f:
		begin("rest", f, f.position + Vector2(randf_range(-36, 36), randf_range(14, 30)), "Ateşte ısınıyor")
		timer = 18.0
	elif wood >= 2:
		begin("fire", null, position, "Ateş yakıyor")
		phase = "act"
		timer = 3.0
	else:
		_do_gather("wood")

func _do_swim() -> void:
	var w := G.water_near(position, 900.0)
	if w == Vector2.INF:
		_do_wander()
		return
	begin("swim", null, w, "Yüzmeye gidiyor")
	timer = 12.0

func _do_house() -> void:
	if house == null:
		if wood >= 10 and stone >= 5:
			var site := position
			for i in 30:
				var q := G.random_land_near(position, 260.0, [2, 3, 1])
				var ok := q.distance_to(G.main.jail_pos) > 260.0
				for s in G.structures:
					if s.kind == "house" and s.position.distance_to(q) < 150.0:
						ok = false
				if ok:
					site = q
					break
			house = G.main.add_structure("house", site, self)
			wood -= 10
			stone -= 5
			G.log_event("%s ev yapmaya başladı" % nick, Color("#ffd54a"))
		elif wood < 10:
			_do_gather("wood")
			activity = "Ev için odun topluyor"
			return
		else:
			_do_gather("stone")
			activity = "Ev için taş topluyor"
			return
	begin("build", house, house.position + Vector2(randf_range(-30, 30), 22), "Ev yapıyor")

## Help raise the town on Ana Ada: finish a half-built building, or start the next one (5 wood).
func _do_city() -> void:
	if G.region_at(position) != 0:
		say("Şehir Ana Ada'da!")
		_do_wander()
		return
	var b = G.nearest(G.structures, position, 6000.0, func(s): return s.kind == "city" and not s.done())
	if b == null:
		if wood < G.CITY_COST:
			_do_gather("wood")
			activity = "Şehir için odun topluyor"
			return
		var typ := G.next_city_type()
		var p := G.port_site(0) if typ == "liman" else G.next_city_plot()
		if p == Vector2.INF:
			if ordered: say("Şehirde yer kalmadı!")
			_do_wander()
			return
		b = G.main.add_structure("city", p, null)
		b.note = typ
		if typ != "liman": G.clear_plot(p)
		wood -= G.CITY_COST
		if typ == "belediye" and G.mayor == "":
			G.mayor = nick
			G.req_next = 150.0
			G.log_event("%s belediyeyi kuruyor, artık belediye başkanı!" % nick, Color("#ffb74d"))
			say("Ben bu şehrin başkanıyım!", 2.5)
		elif typ == G.req_type:
			G.req_type = ""
			G.log_event("%s, başkanın istediği %s yapmaya başladı" % [nick, G.CITY_ACC[typ]], Color("#ffcc80"))
			b.set_meta("asked", true)
			var m = G.mayor_agent()
			if m: m.aff[id] = m.aff.get(id, 0.0) + 10.0
			joy += 5.0
		if G.SHOP_ITEM.has(typ) and G.shop_of(self) == null and not _owns_unfinished_shop():
			b.owner_name = nick
			b.owner_agent = self
		if typ != "belediye" and not b.has_meta("asked"):
			G.log_event("%s şehre %s yapmaya başladı" % [nick, G.CITY_NAMES[b.note]], Color("#ffcc80"))
	begin("citybuild", b, b.position + Vector2(randf_range(-40, 40), 30), "Şehirde %s yapıyor" % G.CITY_NAMES[b.note])

func _do_gather(kind: String) -> void:
	var f = G.nearest(G.resources, position, 4000.0, func(o): return o.is_wood() if kind == "wood" else o.is_stone())
	if f:
		begin(kind, f, f.position + Vector2(randf_range(-18, 18), 12), "Odun topluyor" if kind == "wood" else "Taş topluyor")
		return
	if kind == "wood":
		# no trees left: pull down a house nobody lives in any more
		var h = G.nearest(G.structures, position, 6000.0, func(s): return s.kind == "house" and s.owner_name == "" and not s.has_meta("taken"))
		if h:
			h.set_meta("taken", true)
			begin("demolish", h, h.position + Vector2(randf_range(-20, 20), 22), "Terk edilmiş evi sökmeye gidiyor")
			if randf() < 0.6: say("Ağaç kalmadı, eski evleri sökelim.")
			return
		if randf() < 0.3: say("Adada hiç ağaç kalmadı!")
	_do_wander()

func _do_talk() -> void:
	var o = G.nearest(G.agents, position, 1200.0, func(a): return a != self and a.landed and a.can_chat() and aff.get(a.id, 0.0) > -30.0)
	if o:
		begin("talk", o, o.position, "%s ile konuşmaya gidiyor" % o.nick)
	else:
		if randf() < 0.3: say(G.say_line("bored"))
		_do_wander()

func can_chat() -> bool:
	return jailed <= 0.0 and task not in ["fight", "flee", "chat", "knocked", "sleep"] and not ordered

## Nearest fighter of the other team on this island (war time).
func war_enemy():
	var best = null
	var bd := 3500.0
	for o in G.agents:
		if o == self or o.team == 0 or o.team == team or not o.landed or o.jailed > 0.0 or o.health < 25.0 or o.task == "knocked":
			continue
		if G.region_at(o.position) != G.region_at(position):
			continue
		var d: float = o.position.distance_to(position)
		if d < bd:
			bd = d
			best = o
	return best

func start_fight(o) -> void:
	if o == null or not is_instance_valid(o):
		finish(); return
	if G.region_at(o.position) != G.region_at(position):
		say("O başka adada!")
		finish(); return
	begin("fight", o, o.position, "%s ile kavga ediyor" % o.nick)
	running = true
	fight_logged = false
	kill_mode = false

func _do_raft() -> void:
	if wood < (12 if leave_goal else 20):
		_do_gather("wood")
		activity = "Tekne için odun topluyor" if leave_goal else "Sal için odun topluyor"
		return
	var best: Array = G.nearest_arrival(position)
	begin("raft", best, Vector2(best[0], best[1]), "Tekne yapmaya gidiyor" if leave_goal else "Sal yapmaya gidiyor")
	if not leave_goal:
		say(G.say_line("raft"))

## Sail to the other island.
func _do_travel() -> void:
	var here0 := maxi(0, G.region_at(position))
	var port = G.port_in(here0)
	if port and G.port_in(1 - here0):
		begin("travel", G.port_arrival(here0), port.position + Vector2(randf_range(-20, 20), 20), "Feribota gidiyor (%s)" % G.regions[1 - here0].name)
		set_meta("ferry", true)
		return
	if has_meta("ferry"): remove_meta("ferry")
	if wood < 8:
		_do_gather("wood")
		activity = "Yolculuk için odun topluyor"
		return
	var here := maxi(0, G.region_at(position))
	var there := 1 - here
	var c2: Vector2 = G.main.island_center(there)
	var best: Array = G.arrivals_for(position)[0]
	for a in G.arrivals_for(position):
		if Vector2(a[0], a[1]).distance_to(c2) < Vector2(best[0], best[1]).distance_to(c2):
			best = a
	begin("travel", best, Vector2(best[0], best[1]), "Tekneye gidiyor (%s)" % G.regions[there].name)

func dest_name() -> String:
	return G.regions[1 - maxi(0, G.region_at(position))].name

func _do_wander() -> void:
	begin("wander", null, G.random_land_near(position, 320.0), "Etrafı geziyor")
	timer = randf_range(1.0, 4.0)
	if randf() < 0.15: say(G.say_line("idle"))

# ------------------------------------------------------------------ running tasks
func _move(dt: float) -> bool:
	if path.is_empty():
		moving = false
		return true
	var nxt: Vector2 = path[0]
	var d := nxt - position
	if d.length() < 6.0:
		path.remove_at(0)
		stuck = 0.0
		return path.is_empty()
	var spd := (95.0 if running else 52.0) * (1.2 if pers == "Avcı" and task == "hunt" else 1.0) * (0.72 if age >= 65.0 else 1.0)
	if task == "sleepwalk":
		spd = 30.0
	if G.is_water(position):
		spd *= 0.5
		mode = "swim"
	elif mode == "swim" and task != "swim":
		mode = ""
	var mv := d.normalized() * spd * dt
	if mv.length() > d.length():
		mv = d
	var np := position + mv
	if not G.walkable(np):
		var found := false
		for a in [0.8, -0.8, 1.5, -1.5]:
			var alt: Vector2 = position + mv.rotated(a)
			if G.walkable(alt):
				np = alt
				found = true
				break
		if not found:
			path.remove_at(0)
			return path.is_empty()
	position = np
	if absf(mv.x) > 0.05:
		facing = signf(mv.x)
	walk_phase += spd * dt * 0.22
	moving = true
	stuck += dt
	if stuck > 12.0:
		path.remove_at(0)
		stuck = 0.0
	return false

func _chase(dt: float, target_pos: Vector2, near: float) -> bool:
	# re-path towards a moving target now and then
	tick -= dt
	if tick <= 0.0:
		tick = 1.0
		path = G.find_path(position, target_pos)
	if position.distance_to(target_pos) < near:
		moving = false
		return true
	_move(dt)
	return false

func _run(dt: float) -> void:
	match task:
		"", "chat_wait":
			moving = false
		"wander":
			if _move(dt):
				timer -= dt
				if timer <= 0.0: finish()
		"eat":
			if not is_instance_valid(tgt) or not tgt.is_food():
				finish(); return
			if phase == "go":
				if _move(dt):
					phase = "act"; timer = 2.5; activity = "Meyve yiyor"
			else:
				timer -= dt
				if timer <= 0.0:
					tgt.take()
					food = min(100.0, food + 32.0)
					if tgt.kind == "palm":
						water = minf(100.0, water + 30.0)   # coconut water
					joy += 5.0
					if randf() < 0.5: say(G.say_line("eat"))
					finish()
		"repair":
			if not is_instance_valid(tgt) or tgt.fire > 0.0 or tgt.bhp >= 0.99:
				finish(); return
			if phase == "go":
				if _move(dt):
					phase = "act"; timer = 7.0; activity = "Binayı onarıyor"
			else:
				timer -= dt
				walk_phase += dt * 10.0
				if timer <= 0.0:
					if wood >= 2:
						wood -= 2
						tgt.bhp = 1.0
						tgt.refresh_look()
						var what := G.place_acc(tgt)
						if tgt.owner_name == nick:
							what = "kendi " + ("evini" if tgt.kind == "house" else {"firin": "fırınını", "pazar": "pazarını", "dukkan": "dükkanını"}.get(tgt.note, "binasını"))
						G.log_event("%s, %s onardı" % [nick, what], Color("#c5e1a5"))
						joy += 5.0
					finish()
		"goto":
			if _move(dt):
				activity = "Söylediğin yerde bekliyor"
				if randf() < 0.5: say("Geldim!", 1.2)
				finish()
				begin("rest", null, position, "Söylediğin yerde bekliyor")
				timer = 12.0
				phase = "act"
			queue_redraw()
		"firefight":
			if not is_instance_valid(tgt) or tgt.fire <= 0.0:
				finish(); return
			running = true
			if phase == "go":
				if _move(dt):
					phase = "act"; timer = 1.5
			else:
				timer -= dt
				if timer <= 0.0:
					if not get_meta("bucket", false):
						set_meta("bucket", true)
						activity = "Yangına su taşıyor"
						goal = tgt.position + Vector2(randf_range(-50, 50), randf_range(20, 45))
					else:
						set_meta("bucket", false)
						tgt.fire -= 0.07 * (1.3 if police else 1.0)
						if randf() < 0.15: say(["Bir kova daha!", "Söndü mü?", "Dayan!"][randi() % 3], 1.2)
						if tgt.fire <= 0.0:
							tgt.put_out()
							joy += 10.0
							say("Söndürdük!", 1.5)
							finish(); return
						activity = "Yangın için su almaya koşuyor"
						goal = G.nearest_water(tgt.position)
						if goal == Vector2.INF:
							finish(); return
					path = G.find_path(position, goal)
					phase = "go"
		"field":
			if not is_instance_valid(tgt) or tgt.kind != "field":
				finish(); return
			if phase == "go":
				if _move(dt):
					phase = "act"; timer = 6.0; activity = "Tarlada çalışıyor"
			else:
				timer -= dt
				walk_phase += dt * 6.0
				if timer <= 0.0:
					if tgt.progress >= 1.0:
						wheat += 4
						tgt.progress = 0.0
						tgt.queue_redraw()
						if randf() < 0.5:
							G.log_event("%s tarladan 4 buğday hasat etti" % nick, Color("#e8c547"))
						say(["Bereketli bir hasat!", "Buğdaylar altın gibi!", "Fırına götüreyim."][randi() % 3], 1.8)
						joy += 6.0
					finish()
		"sellwheat":
			if not G.is_shop(tgt) or tgt.note != "firin":
				finish(); return
			if phase == "go":
				if _move(dt):
					phase = "act"; timer = 2.0; activity = "Fırına buğday satıyor"
			else:
				timer -= dt
				if timer <= 0.0:
					var n := wheat
					wheat = 0
					var own = G.shop_owner(tgt)
					tgt.flour += n
					var pay := 0
					if own != self:
						pay = mini(n, tgt.till)
						tgt.till -= pay
						if pay < n and own and own.wood > 0:   # the baker pays the rest from their own wood
							var more: int = mini(n - pay, own.wood)
							own.wood -= more
							pay += more
						wood += pay
					tgt.queue_redraw()
					if own == self:
						G.log_event("%s, kendi fırınına %d buğday getirdi" % [nick, n], Color("#e8c547"))
					else:
						G.log_event("%s, %s %d buğday sattı (%d odun)" % [nick, G.shop_to(tgt), n, pay], Color("#e8c547"))
					finish()
		"arrest":
			if not is_instance_valid(tgt) or tgt.crime == "" or tgt.jailed > 0.0 or not tgt.landed or G.region_at(tgt.position) != G.region_at(position):
				finish(); return
			timer += dt
			if timer > 40.0:
				say("Kaçırdım...", 1.5)
				finish(); return
			if _chase(dt, tgt.position, 26.0):
				if tgt.pers in ["Agresif", "Deli"] and randf() < 0.3 and not tgt.has_meta("resisted"):
					tgt.set_meta("resisted", true)
					tgt.say("Beni alamazsın!", 2.0)
					tgt.start_fight(self)
					finish(); return
				if tgt.has_meta("resisted"): tgt.remove_meta("resisted")
				tgt.police_arrest(self)
				finish()
		"hospital":
			if not is_instance_valid(tgt):
				finish(); return
			if phase == "go":
				if _move(dt):
					phase = "act"; activity = "Hastanede tedavi oluyor"
					var doc = G.nearest(G.agents, position, 400.0, func(a): return a != self and a.pers == "Doktor" and a.landed)
					timer = 5.0 if doc else 10.0
					set_meta("doc", doc.nick if doc else "")
			else:
				timer -= dt
				if timer <= 0.0:
					health = minf(100.0, health + 55.0)
					var was_sick := sick > 0.0
					sick = 0.0
					energy = minf(100.0, energy + 15.0)
					var dn: String = get_meta("doc", "")
					if dn != "":
						G.log_event("Doktor %s, %s hastanede tedavi etti" % [dn, G.acc(nick)], Color("#b9fbc0"))
					else:
						G.log_event("%s hastanede %s" % [nick, "iyileşti" if was_sick else "yaralarını sardırdı"], Color("#b9fbc0"))
					if randf() < 0.5: say(["Kendimi çok iyi hissediyorum!", "Sağ olun doktor!", "Hastane iyi ki var!"][randi() % 3])
					finish()
		"campaign":
			if G.campaign_t <= 0.0 or not nick in G.candidates:
				finish(); return
			if phase == "go":
				if _move(dt):
					phase = "act"; timer = 9.0; tick = 0.0; activity = "Miting yapıyor"
					if get_meta("rally", -1) != G.day:
						set_meta("rally", G.day)
						G.log_event("%s şehirde miting yapıyor" % nick, Color("#ce93d8"))
			else:
				timer -= dt
				tick -= dt
				walk_phase += dt * 4.0
				if tick <= 0.0:
					tick = 2.5
					say(["Bana oy verin!", "Her mahalleye çeşme!", "Ekmek ucuzlayacak!", "Daha çok polis, daha az hırsız!", "Hastaneler bedava!", "Bu şehir daha güzel olacak!", "Oylar %s'e!" % nick][randi() % 7], 2.2)
					for o in G.agents:
						if o == self or not o.landed or o.mode == "sleep" or o.position.distance_to(position) > 320.0:
							continue
						var cur: float = o.aff.get(id, 0.0)
						o.aff[id] = cur + (randf_range(2.0, 7.0) if cur > -25.0 else randf_range(-4.0, 1.0)) * (1.4 if pers in ["Sosyal", "Şakacı"] else 1.0)
				if timer <= 0.0:
					finish()
		"buy":
			if not G.is_shop(tgt) or tgt.stock <= 0:
				if is_instance_valid(tgt) and phase == "act": say("Bitmiş! Raf boş.")
				finish(); return
			if phase == "go":
				if _move(dt):
					phase = "act"; timer = 2.0; activity = "Alışveriş yapıyor"
			else:
				timer -= dt
				if timer <= 0.0:
					var price: int = G.SHOP_PRICE[tgt.note]
					if wood < price:
						say("Odunum yetmiyor..."); finish(); return
					wood -= price
					tgt.till += price
					tgt.stock -= 1
					tgt.queue_redraw()
					match tgt.note:
						"firin": food = minf(100.0, food + 45.0); joy += 6.0
						"pazar": food = minf(100.0, food + 30.0); water = minf(100.0, water + 8.0); joy += 4.0
						"dukkan": water = minf(100.0, water + 55.0); joy += 3.0
					var own = G.shop_owner(tgt)
					if own and own.can_chat():
						own.aff[id] = own.aff.get(id, 0.0) + 2.0
						if randf() < 0.3: own.say(["Afiyet olsun!", "Yine bekleriz!", "Taze taze!", "Hayırlı alışverişler!"][randi() % 4])
					if own: aff[own.id] = aff.get(own.id, 0.0) + 1.5
					G.log_event("%s, %s %s aldı (%d odun)" % [nick, G.shop_from(tgt), G.SHOP_ITEM[tgt.note], price], Color("#d7ccc8"))
					if randf() < 0.4: say(G.say_line("eat") if tgt.note != "dukkan" else "Oh, buz gibi su!")
					finish()
		"pick":
			if not is_instance_valid(tgt) or not tgt.is_food():
				finish(); return
			if phase == "go":
				if _move(dt):
					phase = "act"; timer = 3.0; activity = "Pazar için elma topluyor"
			else:
				timer -= dt
				if timer <= 0.0:
					tgt.take()
					set_meta("picked", true)
					finish()
					_do_shopwork()
		"shopwork":
			if not G.is_shop(tgt) or tgt.owner_name != nick:
				finish(); return
			if phase == "go":
				if _move(dt):
					phase = "act"; timer = 12.0
			else:
				timer -= dt
				walk_phase += dt * 6.0
				if timer <= 0.0:
					var add := 3
					if tgt.note == "firin":
						if wheat > 0:
							tgt.flour += wheat
							wheat = 0
						var use := mini(2, tgt.flour)
						tgt.flour -= use
						add = 1 + use * 3
						if use == 0 and randf() < 0.5: say("Buğday yok, az ekmek çıktı...", 2.0)
					if tgt.note == "pazar":
						add = 3 if has_meta("picked") else 0
						if has_meta("picked"): remove_meta("picked")
						if add == 0: say("Adada elma kalmadı!")
					tgt.stock = mini(G.SHOP_MAX, tgt.stock + add)
					if tgt.till > 0:
						wood += tgt.till
						if tgt.till >= 4:
							G.log_event("%s kasadaki %d odunu aldı" % [nick, tgt.till], Color("#d7ccc8"))
						tgt.till = 0
					tgt.queue_redraw()
					if add > 0 and randf() < 0.4:
						say({"firin": "Ekmekler fırından çıktı!", "pazar": "Taze elmalar geldi!", "dukkan": "Rafları doldurdum!"}[tgt.note])
					joy += 3.0
					finish()
		"citybuild":
			if not is_instance_valid(tgt) or tgt.kind != "city":
				finish(); return
			if phase == "go":
				if _move(dt):
					phase = "act"; timer = 10.0
			else:
				timer -= dt
				walk_phase += dt * 10.0
				tgt.progress = minf(1.0, tgt.progress + dt / 30.0)
				tgt.queue_redraw()
				if randf() < dt * 0.04: say(G.say_line("build"))
				if tgt.done() and tgt.has_meta("open"):
					joy += 8.0
					finish()
				elif tgt.done():
					tgt.set_meta("open", true)
					if tgt.note == "liman":
						G.open_ferry()
					if G.SHOP_ITEM.has(tgt.note):
						tgt.stock = 3
					if tgt.note == "belediye":
						G.log_event("Ada Şehri kuruldu! İlk bina: belediye", Color("#ffcc80"))
					else:
						if tgt.owner_name != "":
							G.log_event("%s açıldı, %s satıyor!" % [G.shop_title(tgt), G.SHOP_ITEM[tgt.note]], Color("#ffcc80"))
						else:
							G.log_event("Şehirde yeni bir %s açıldı! (%s)" % [G.CITY_NAMES[tgt.note], nick], Color("#ffcc80"))
					joy += 12.0
					psych += 5.0
					finish()
				elif timer <= 0.0:
					finish()
		"drink":
			if phase == "go":
				if _move(dt):
					phase = "act"; timer = 3.0; activity = "Su içiyor"
			else:
				timer -= dt
				walk_phase += dt * 3.0
				if timer <= 0.0:
					if position.distance_to(goal) < 60.0:
						water = 100.0
						joy += 3.0
						if randf() < 0.4: say(["Oh be, kana kana içtim!", "Buz gibi su!", "Hayat suyu!"][randi() % 3])
					finish()
		"demolish":
			if not is_instance_valid(tgt) or tgt.kind != "house":
				finish(); return
			if phase == "go":
				if _move(dt):
					phase = "act"; timer = 7.0; activity = "Evi söküyor"
			else:
				timer -= dt
				walk_phase += dt * 10.0
				if timer <= 0.0:
					wood += 4 + int(6.0 * tgt.progress)
					G.log_event("%s terk edilmiş bir evi söküp odun yaptı" % nick, Color("#d7b98e"))
					G.structures.erase(tgt)
					tgt.queue_free()
					finish()
		"eat_inv":
			timer -= dt
			if timer <= 0.0:
				meat -= 1
				food = min(100.0, food + 45.0)
				joy += 6.0
				say(G.say_line("eat"))
				finish()
		"hunt":
			if not is_instance_valid(tgt) or not tgt.alive:
				finish(); return
			timer += dt
			if timer > 25.0:
				finish(); return
			if pers == "Avcı":
				running = true
			if _chase(dt, tgt.position, 16.0):
				tgt.catch()
				meat += 3 if pers == "Avcı" else 2
				G.log_event("%s bir tavşan avladı" % nick, Color("#c8e6c9"))
				finish()
				_do_eat()
		"wood", "stone":
			if not is_instance_valid(tgt) or (tgt.amount <= 0):
				finish(); return
			if phase == "go":
				if _move(dt):
					phase = "act"; timer = 3.5
					activity = "Ağaç kesiyor" if task == "wood" else "Taş kırıyor"
			else:
				timer -= dt
				walk_phase += dt * 10.0
				if timer <= 0.0:
					tgt.take()
					if task == "wood": wood += 3
					else: stone += 2
					if randf() < 0.25: say(G.say_line(task))
					finish()
		"build":
			if not is_instance_valid(house):
				house = null; finish(); return
			if phase == "go":
				if _move(dt):
					phase = "act"; timer = 8.0
			else:
				timer -= dt
				walk_phase += dt * 10.0
				house.progress = min(1.0, house.progress + dt / 40.0)
				house.queue_redraw()
				if randf() < dt * 0.05: say(G.say_line("build"))
				if house.done():
					G.log_event("%s evini bitirdi!" % nick, Color("#ffd54a"))
					say(G.say_line("house_done"))
					joy += 20.0
					psych += 10.0
					finish()
				elif timer <= 0.0:
					finish()
		"fire":
			timer -= dt
			if timer <= 0.0:
				wood -= 2
				var p := position + Vector2(facing * 26, 6)
				if house and house.done() and position.distance_to(house.position) < 120:
					p = house.position + Vector2(70, 30)
				var s: Structure = G.main.add_structure("fire", p, self)
				s.fuel = 160.0
				finish()
				begin("rest", s, s.position + Vector2(-30, 18), "Ateşte ısınıyor")
				timer = 15.0
		"rest":
			if phase == "go":
				if _move(dt): phase = "act"
			else:
				timer -= dt
				if timer <= 0.0 or temp > 55.0: finish()
		"sleep":
			if phase == "go":
				if _move(dt):
					phase = "act"
					mode = "sleep"
					activity = "Uyuyor"
					if randf() < 0.4: say(G.say_line("sleep"))
			else:
				mode = "sleep"
				var day_now := not G.is_night()
				if (energy >= 98.0 and day_now) or (energy >= 100.0) or food < 10.0 or temp < 16.0:
					mode = ""
					finish()
				elif pers == "Uyurgezer" and not day_now and randf() < dt * 0.012:
					mode = ""
					begin("sleepwalk", null, G.random_land_near(position, 260.0, [1, 2, 3, 4, 5]), "Uykusunda yürüyor")
					sleepwalking = true
					say(G.say_line("sleepwalk"))
					G.log_event("%s uykusunda yürüyor!" % nick, Color("#d1c4ff"))
		"swim":
			if phase == "go":
				if _move(dt):
					phase = "act"; activity = "Yüzüyor"; mode = "swim"
					if randf() < 0.6: say(G.say_line("swim"))
			else:
				mode = "swim"
				timer -= dt
				joy += dt * 0.7
				if path.is_empty():
					var w := G.water_near(position, 80.0)
					if w != Vector2.INF: path = PackedVector2Array([w])
				_move(dt)
				mode = "swim"
				if timer <= 0.0:
					mode = ""
					finish()
					var l := G.random_land_near(position, 120.0)
					begin("wander", null, l, "Sudan çıkıyor")
					timer = 0.5
		"talk":
			if not is_instance_valid(tgt) or not tgt.can_chat():
				finish(); return
			if _chase(dt, tgt.position, 34.0):
				_start_chat(tgt)
		"chat":
			if not is_instance_valid(tgt) or tgt.task != "chat":
				finish(); return
			facing = signf(tgt.position.x - position.x) if tgt.position.x != position.x else facing
			timer -= dt
			tick -= dt
			if tick <= 0.0 and phase == "lead":
				tick = 1.6
				var speaker = self if randi() % 2 == 0 else tgt
				var a: float = aff.get(tgt.id, 0.0)
				var line := "chat_good" if a > -5.0 else "chat_bad"
				if speaker.pers == "Şakacı" and randf() < 0.6:
					line = "joke"
				speaker.say(G.say_line(line), 1.6)
			if timer <= 0.0 and phase == "lead":
				_end_chat()
		"fight":
			if not is_instance_valid(tgt) or not tgt.landed:
				finish(); return
			if phase == "go":
				timer += dt
				if timer > 20.0:
					finish(); return
				if _chase(dt, tgt.position, 24.0):
					phase = "act"; timer = 3.5; tick = 0.0
					if not fight_logged:
						fight_logged = true
						say(G.say_line("attack"))
						G.log_event("%s, %s saldırdı!" % [nick, G.dat(tgt.nick)], Color("#ff6b6b"))
						if G.war_t <= 0.0 and not ordered and not (tgt.police and police) and not tgt.police and randf() < 0.5:
							G.report(self, "kavga")
			else:
				timer -= dt
				tick -= dt
				facing = signf(tgt.position.x - position.x) if tgt.position.x != position.x else facing
				if position.distance_to(tgt.position) > 40.0:
					phase = "go"; timer = 0.0; return
				if tick <= 0.0:
					tick = 0.7
					tgt.on_attacked(self, randf_range(4, 8) * (1.6 if kill_mode and tgt.task == "knocked" else 1.0))
				if not is_instance_valid(tgt) or task != "fight":
					return
				if kill_mode:
					if timer < -25.0:
						kill_mode = false
						finish()
					return
				if timer <= 0.0 or tgt.mode == "sleep":
					fight_cd = randf_range(60, 120)
					tgt.fight_cd = max(tgt.fight_cd, 60.0)
					joy += 4.0 if pers in ["Agresif", "Deli"] else -4.0
					finish()
		"knocked":
			mode = "sleep"
			timer -= dt
			if timer <= 0.0:
				mode = ""
				psych -= 8.0
				finish()
		"sleepwalk":
			energy += dt * 0.6
			if G.is_water(position) and randf() < dt * 0.5:
				sleepwalking = false
				say(G.say_line("wake"))
				joy -= 10.0
				G.log_event("%s suya düşüp uyandı!" % nick, Color("#9be7ff"))
				finish()
				return
			if _move(dt):
				sleepwalking = false
				begin("sleep", null, position, "Uyuyor")
		"give":
			if not is_instance_valid(tgt) or meat <= 0:
				finish(); return
			if _chase(dt, tgt.position, 30.0):
				meat -= 1
				tgt.meat += 1
				tgt.aff[id] = tgt.aff.get(id, 0.0) + 15.0
				aff[tgt.id] = aff.get(tgt.id, 0.0) + 5.0
				say(G.say_line("give"))
				G.log_event("%s, %s et verdi" % [nick, G.dat(tgt.nick)], Color("#c8e6c9"))
				finish()
		"heal":
			if not is_instance_valid(tgt) or (tgt.health >= 95.0 and tgt.sick <= 0.0):
				finish(); return
			if phase == "go":
				if _chase(dt, tgt.position, 28.0):
					phase = "act"; timer = 4.0; activity = "%s tedavi ediyor" % G.acc(tgt.nick)
					say(G.say_line("heal"))
			else:
				timer -= dt
				walk_phase += dt * 6.0
				if position.distance_to(tgt.position) > 60.0:
					phase = "go"; return
				if timer <= 0.0:
					tgt.health = minf(100.0, tgt.health + 35.0)
					tgt.sick = 0.0
					tgt.psych += 5.0
					tgt.aff[id] = tgt.aff.get(id, 0.0) + 20.0
					joy += 8.0
					G.log_event("Doktor %s, %s tedavi etti" % [nick, G.acc(tgt.nick)], Color("#b9fbc0"))
					finish()
		"steal":
			if not is_instance_valid(tgt) or not tgt.landed:
				finish(); return
			timer += dt
			if timer > 30.0:
				finish(); return
			if _chase(dt, tgt.position, 22.0):
				steal_cd = 150.0
				var what := ""
				if tgt.meat >= 1:
					tgt.meat -= 1; meat += 1; what = "etini"
				elif tgt.wood >= 3:
					tgt.wood -= 3; wood += 3; what = "odununu"
				else:
					tgt.stone -= 2; stone += 2; what = "taşını"
				var caught := randf() < (0.2 if tgt.mode == "sleep" else 0.45)
				if caught:
					say(G.say_line("caught"))
					tgt.say(G.say_line("robbed"))
					tgt.aff[id] = tgt.aff.get(id, 0.0) - 35.0
					G.log_event("%s, %s %s çalarken yakalandı!" % [nick, G.gen(tgt.nick), what], Color("#ff9f43"))
					G.report(self, "hırsızlık")
					if tgt.mode != "sleep" and tgt.pers != "Korkak" and tgt.can_chat():
						tgt.start_fight(self)
				else:
					say(G.say_line("steal"))
					G.log_event("%s, %s %s çaldı" % [nick, G.gen(tgt.nick), what], Color("#ffcc80"))
					if randf() < 0.3: G.report(self, "hırsızlık")
				finish()
				_do_wander()
		"snowman":
			if phase == "go":
				if _move(dt):
					phase = "act"; timer = 7.0; activity = "Kardan adam yapıyor"
			else:
				timer -= dt
				walk_phase += dt * 8.0
				if timer <= 0.0:
					var s: Structure = G.main.add_structure("snowman", position + Vector2(facing * 26, 4), null)
					s.owner_name = ""
					joy += 18.0
					snow_cd = 400.0
					G.log_event("%s kardan adam yaptı!" % nick, Color("#ffffff"))
					finish()
		"flee":
			timer -= dt
			if _move(dt) or timer <= 0.0:
				finish()
		"raft":
			if phase == "go":
				if _move(dt):
					phase = "act"; timer = 10.0; activity = "Tekne yapıyor" if leave_goal else "Sal yapıyor"
			else:
				timer -= dt
				walk_phase += dt * 10.0
				if timer <= 0.0:
					var a: Array = tgt
					if leave_goal:
						wood = max(0, wood - 12)
						G.log_event("%s tekne yaptı ve adadan ayrıldı!" % nick, Color("#ff9f43"))
						G.main.send_away(self, Vector2(a[0], a[1]), Vector2(a[2], a[3]), 1)
					else:
						wood -= 20
						G.log_event("%s sal yaptı ve adadan kaçtı!" % nick, Color("#ff9f43"))
						G.main.send_away(self, Vector2(a[0], a[1]), Vector2(a[2], a[3]))
		"travel":
			if phase == "go":
				if _move(dt):
					var fer: bool = has_meta("ferry")
					phase = "act"; timer = 2.0 if fer else 6.0; activity = "Feribota biniyor" if fer else "Tekne yapıyor"
			else:
				timer -= dt
				if not has_meta("ferry"): walk_phase += dt * 10.0
				if timer <= 0.0:
					var fer2: bool = has_meta("ferry")
					if has_meta("ferry"): remove_meta("ferry")
					if not fer2: wood = maxi(0, wood - 8)
					travel_goal = false
					G.main.voyage(self, tgt, fer2)
		"bury":
			if not is_instance_valid(tgt) or tgt.kind != "secret":
				finish(); return
			if phase == "go":
				if _move(dt):
					phase = "act"; timer = 8.0
			else:
				timer -= dt
				walk_phase += dt * 8.0
				tgt.progress = clampf(1.0 - timer / 8.0, 0.0, 1.0)
				tgt.queue_redraw()
				if timer <= 0.0:
					tgt.progress = 1.0
					say("Kimse görmedi...", 2.0)
					finish()
		"jail":
			if _move(dt):
				timer -= dt
				if timer <= 0.0:
					timer = randf_range(2, 5)
					path = G.find_path(position, G.main.jail_pos + Vector2(randf_range(-80, 80), randf_range(-40, 40)))
					if randf() < 0.2: say(G.say_line("jail"))

func _start_chat(o) -> void:
	lonely = 0.0
	o.lonely = 0.0
	say(G.say_line("hello"), 1.4)
	task = "chat"; phase = "lead"; timer = 6.0; tick = 1.4; tgt = o
	activity = "%s ile konuşuyor" % o.nick
	moving = false
	o.task = "chat"; o.phase = "follow"; o.tgt = self; o.timer = 99.0; o.moving = false
	o.mode = ""
	o.path = PackedVector2Array()
	o.activity = "%s ile konuşuyor" % nick

func _end_chat() -> void:
	var o = tgt
	var compat := 0.0
	if pers == o.pers: compat += 4.0
	if "Agresif" in [pers, o.pers]: compat -= 6.0
	if "Sosyal" in [pers, o.pers]: compat += 5.0
	if "Şakacı" in [pers, o.pers]: compat += 6.0
	if "Hırsız" in [pers, o.pers]: compat -= 3.0
	if "Deli" in [pers, o.pers]: compat += randf_range(-10, 10)
	if team != 0 and team == o.team: compat += 6.0
	var dv := randf_range(-10, 14) + compat
	aff[o.id] = clampf(aff.get(o.id, 0.0) + dv, -100, 100)
	o.aff[id] = clampf(o.aff.get(id, 0.0) + dv + randf_range(-4, 4), -100, 100)
	var good := dv > 0
	for p in [self, o]:
		p.joy += (14.0 if good else -6.0) + (10.0 if "Şakacı" in [pers, o.pers] and p.pers != "Şakacı" else 0.0)
		p.psych += 4.0 if good else -4.0
	if not good and dv < -8:
		G.log_event("%s ile %s tartıştı" % [nick, o.nick], Color("#ffb4a2"))
	elif good and randf() < 0.2:
		G.log_event("%s ile %s sohbet etti" % [nick, o.nick], Color("#e0e0e0"))
	elif aff[o.id] > 60 and randf() < 0.3:
		G.log_event("%s ile %s çok iyi arkadaş oldu" % [nick, o.nick], Color("#b9fbc0"))
	o.finish()
	finish()

func on_attacked(by, dmg: float) -> void:
	if dead:
		return
	health -= dmg
	if by.kill_mode:
		if health <= 0.0:
			_killed_by(by)
			return
		if health < 14.0 and task != "knocked":
			_knock_out()
		if task == "knocked":
			hit_t = 0.25
			return
	elif health < 14.0 and task != "knocked" and _wants_kill(by):
		# the attacker decides to finish the job
		by.kill_mode = true
		by.timer = 0.0
		G.log_event("%s, yerdeki %s vurmaya devam ediyor!" % [by.nick, G.acc(nick)], Color("#ff4d4d"))
		by.say("Bitti senin işin!", 2.0)
		_knock_out()
		say("Yardım edin!", 2.0)
		_call_help(by)
		return
	if health < 14.0:
		health = 14.0
		if task != "knocked":
			G.log_event("%s yere yığıldı!" % nick, Color("#ff9f43"))
			if task == "chat" and is_instance_valid(tgt):
				tgt.finish()
			task = ""
			begin("knocked", null, position, "Baygın yatıyor")
			phase = "act"
			mode = "sleep"
			timer = 14.0
			by.fight_cd = 120.0
			fight_cd = 180.0
			by.finish()
		return
	if task == "knocked":
		return
	hit_t = 0.25
	aff[by.id] = clampf(aff.get(by.id, 0.0) - 12.0, -100, 100)
	psych -= 2.0
	joy -= 1.5
	if mode == "sleep":
		mode = ""
	if task == "chat" and is_instance_valid(tgt) and tgt != by:
		tgt.finish()
	for w in G.agents:
		if w != self and w != by and w.position.distance_to(position) < 260.0:
			w.psych -= 0.4
			w.aff[by.id] = w.aff.get(by.id, 0.0) - 1.5
			if w.team != 0 and w.team == team and w.can_chat() and randf() < 0.5:
				w.start_fight(by)
	if task == "fight" and tgt == by:
		return
	if randf() < 0.4: say(G.say_line("hurt"), 1.5)
	if ordered and task != "jail":
		ordered = false
	if pers in ["Agresif", "Deli"] or (health > 55.0 and pers != "Korkak" and randf() < 0.5):
		task = ""
		start_fight(by)
		fight_logged = true
	else:
		task = ""
		var away: Vector2 = position + (position - by.position).normalized() * 300.0
		begin("flee", null, G.random_land_near(away, 80.0), "Kaçıyor")
		running = true
		timer = 6.0
		say(G.say_line("flee"), 1.5)

## Volcano erupting nearby: run away from it.
func panic(from: Vector2) -> void:
	if not landed or jailed > 0.0 or task == "knocked":
		return
	finish()
	var away: Vector2 = (position - from).normalized()
	begin("flee", null, G.random_land_near(position + away * 500.0, 150.0), "Yanardağdan kaçıyor")
	running = true
	timer = 8.0
	say("Yanardağ patlıyor! Kaçın!", 2.5)

func burn(d: float) -> void:
	health -= d
	burnt = 2.0
	hit_t = 0.4
	say("Ahh! Yanıyorum!", 1.5)

## Arrive at the other island after a voyage.
func arrive_travel(p: Vector2) -> void:
	position = p
	last_pos = p
	visible = true
	landed = true
	set_process(true)
	G.log_event("%s %s vardı" % [nick, G.dat(G.region_name(p))], Color("#9be7ff"))
	if wanted:
		arrest_for_murder.call_deferred()
	say("Yeni bir ada!" if G.region_at(p) == 1 else "Eve döndüm!")
	G.changed.emit()
	finish()

## Would this attacker go on hitting someone who is already down?
func _wants_kill(by) -> bool:
	var a: float = by.aff.get(id, 0.0)
	var p := 0.0
	if by.pers in ["Agresif", "Deli"]:
		p = 0.18 + (0.25 if a < -60.0 else 0.0)
	elif a < -80.0:
		p = 0.06
	if by.ordered:
		p = 0.0       # a player "Saldır" only beats people up; "Öldür" kills
	return randf() < p

func _knock_out() -> void:
	health = maxf(health, 1.0)
	if task == "chat" and is_instance_valid(tgt):
		tgt.finish()
	task = ""
	begin("knocked", null, position, "Baygın yatıyor")
	phase = "act"
	mode = "sleep"
	timer = 14.0
	fight_cd = 180.0

## Friends and team-mates nearby rush in to stop a killing.
func _call_help(by) -> void:
	for w in G.agents:
		if w == self or w == by or not w.landed or w.position.distance_to(position) > 450.0:
			continue
		w.aff[by.id] = w.aff.get(by.id, 0.0) - 20.0
		var friend: bool = w.aff.get(id, 0.0) > 40.0 or (w.team != 0 and w.team == team)
		if friend and w.pers != "Korkak" and w.can_chat() and randf() < 0.7:
			w.start_fight(by)
			w.say("Bırak onu!", 1.6)

func _killed_by(by) -> void:
	by.kill_mode = false
	by.fight_cd = 200.0
	by.say("...", 1.5)
	by.psych -= 15.0
	for w in G.agents:
		if w != self and w != by:
			w.aff[by.id] = w.aff.get(by.id, 0.0) - (60.0 if w.aff.get(id, 0.0) > 30.0 else 25.0)
			if w.position.distance_to(position) < 500.0:
				w.psych -= 12.0
	by.finish()
	# nobody around to see it? the killer may hide the body
	var seen := false
	for w in G.agents:
		if w != self and w != by and w.landed and w.mode != "sleep" and w.position.distance_to(position) < 350.0:
			seen = true
	if not seen and randf() < 0.6 and G.tile(position) not in [0, 4, 9]:
		_hidden_by(by)
		return
	G.report(by, "cinayet")
	die("öldürüldü", "Gün %d · %s tarafından öldürüldü" % [G.day, by.nick], "%s, %s öldürdü!" % [by.nick, G.acc(nick)])

## The body is left where it fell and the killer buries it in secret.
func _hidden_by(by) -> void:
	dead = true
	var s: Structure = G.main.add_structure("secret", position, null)
	s.owner_name = nick
	s.note = by.nick
	s.fuel = float(id)
	s.progress = 0.0
	var lk := look()
	lk.mode = ""
	lk.moving = false
	s.set_meta("look", lk)
	G.log_event("%s, %s öldürdü ve cesedi gizlice gömüyor..." % [by.nick, G.acc(nick)], Color("#b388ff"))
	by.begin("bury", s, position + Vector2(18, 0), "Bir şeyler kazıyor")
	by.timer = 8.0
	remove()

## A hidden body was found: turn it into a grave and arrest the killer.
static func reveal(s: Structure, finder) -> void:
	var victim := s.owner_name
	var killer_name := s.note
	var vid := int(s.fuel)
	s.kind = "grave"
	s.note = "Gün %d · %s tarafından öldürüldü" % [G.day, killer_name]
	s.set_process(false)
	s.queue_redraw()
	G.log_event("%s gizli bir mezar buldu: %s öldürülmüş!" % [finder.nick, victim], Color("#ff4d4d"))
	finder.say("Burada bir ceset var!", 2.5)
	for o in G.agents:
		if o.aff.get(vid, 0.0) > 30.0:
			o.joy -= 20.0
			o.psych -= 12.0
	var k = null
	for o in G.agents:
		if o.nick == killer_name:
			k = o
	if k == null:
		G.log_event("Katil %s artık adada değil" % killer_name, Color("#cfcfcf"))
		return
	for o in G.agents:
		if o != k:
			o.aff[k.id] = o.aff.get(k.id, 0.0) - 40.0
	if not k.landed:
		k.wanted = true
		G.log_event("Katil %s! Karaya çıkınca yakalanacak" % killer_name, Color("#ffd54a"))
		return
	k.arrest_for_murder()

func arrest_for_murder() -> void:
	wanted = false
	kill_mode = false
	if task == "bury" and is_instance_valid(tgt):
		tgt.progress = 1.0
	finish()
	murder_arrest = true
	order("jail")
	murder_arrest = false
	jailed = JAIL_TIME * 2.0
	G.log_event("%s cinayetten tutuklandı!" % nick, Color("#ffd54a"))
	say("Ben yapmadım!", 2.5)

func die(reason: String, note := "", log_text := "") -> void:
	if dead:
		return
	dead = true
	G.log_event(log_text if log_text != "" else "%s %s" % [nick, reason], Color("#cfcfcf") if log_text == "" else Color("#ff4d4d"))
	var g: Structure = G.main.add_structure("grave", position, null)
	g.owner_name = nick
	g.note = note if note != "" else "Gün %d · %s" % [G.day, reason.replace(" öldü", "").replace("hayatını kaybetti", "vefat")]
	for o in G.agents:
		if o != self and o.aff.get(id, 0.0) > 30.0:
			o.joy -= 25.0
			o.psych -= 15.0
			o.say("Hayır! %s..." % nick, 3.0)
	g.queue_redraw()
	remove()

func remove() -> void:
	G.agents.erase(self)
	for o in G.agents:
		if o.task in ["chat", "talk", "fight"] and o.tgt == self:
			o.finish()
	if house and is_instance_valid(house):
		house.owner_name = ""
		house.owner_agent = null
		house.queue_redraw()
	G.changed.emit()
	if G.main.selected == self:
		G.main.select(null)
	queue_free()

# ------------------------------------------------------------------ player commands
func order(cmd: String, arg = null) -> void:
	if jailed > 0.0 and cmd != "free":
		say("Hapisteyim, yapamam!")
		return
	task = ""
	mode = ""
	match cmd:
		"eat": _do_eat()
		"hunt": _do_hunt()
		"sleep": start_sleep()
		"drink": _do_drink()
		"swim": _do_swim()
		"talk": _do_talk()
		"house":
			_do_house()
		"travel":
			travel_goal = not travel_goal
			if travel_goal:
				leave_goal = false
				say("%s gidiyorum!" % G.dat(dest_name()))
				_do_travel()
			else:
				say("Burada kalayım.")
				finish()
			ordered = travel_goal
			return
		"volcano":
			if G.main.volcano and G.region_at(position) == 1:
				G.main.volcano.throw_in(self)
			return
		"leave":
			leave_goal = not leave_goal
			if leave_goal:
				say("Bu adadan gidiyorum!")
				G.log_event("%s tekne yapıp adadan gitmeye karar verdi" % nick, Color("#ffcc80"))
				_do_raft()
			else:
				say("Vazgeçtim, burada kalıyorum.")
				finish()
			ordered = false
			return
		"attack":
			start_fight(arg)
		"kill":
			start_fight(arg)
			kill_mode = task == "fight"
			if kill_mode:
				say("Seni öldüreceğim!", 2.0)
		"wood": _do_gather("wood")
		"goto":
			var p: Vector2 = arg
			if G.region_at(p) != G.region_at(position):
				say("Orası başka ada, önce oraya gideyim!", 2.0)
				travel_goal = true
				_do_travel()
				ordered = true
				return
			begin("goto", null, p, "Söylediğin yere gidiyor")
			if randf() < 0.6: say(["Tamam, gidiyorum!", "Hemen!", "Oraya mı? Peki."][randi() % 3], 1.5)
		"city": _do_city()
		"shop": _do_shopwork()
		"fire":
			if wood >= 2:
				begin("fire", null, position, "Ateş yakıyor"); phase = "act"; timer = 2.0
			else:
				_do_gather("wood")
		"jail":
			jailed = JAIL_TIME
			position = G.main.jail_pos + Vector2(randf_range(-50, 50), randf_range(-20, 20))
			if not murder_arrest:
				G.log_event("%s tutuklandı!" % nick, Color("#ffd54a"))
			say(G.say_line("jail"))
			begin("jail", null, position, "Hapiste")
			timer = 3.0
			return
		"free":
			jailed = 0.0
			G.log_event("%s serbest bırakıldı" % nick, Color("#ffd54a"))
			finish()
			begin("wander", null, G.main.jail_pos + Vector2(0, 200), "Hapisten çıkıyor")
			timer = 1.0
			return
	ordered = task != ""

func status_line() -> String:
	var t: String = TEAMS[team] if team != 0 else "Yalnız"
	return "%s · %d yaş · %s · %s%s · %s" % [G.region_name(position), int(age), t, pers, " · HASTA" if sick > 0.0 else "", activity]

## Hair turns grey after 45 and white by 70.
func hair_now() -> Color:
	return hair.lerp(Color("#dcdcdc"), clampf((age - 45.0) / 25.0, 0.0, 1.0))

func _escape_rate() -> float:
	var r: float = {"Deli": 0.0035, "Hırsız": 0.003, "Agresif": 0.0025, "Korkak": 0.0002}.get(pers, 0.0006)
	if age >= 65.0: r *= 0.4
	if G.police_count() > 0: r *= 0.7
	return r

## Breaks out of jail: wanted, runs far away, police give chase.
func _escape() -> void:
	jailed = 0.0
	crime = "kaçak"
	finish()
	var away := G.random_land_near(position, 900.0, [2, 3])
	for i in 6:
		if away.distance_to(G.main.jail_pos) > 500.0: break
		away = G.random_land_near(position, 900.0, [2, 3])
	begin("wander", null, away, "Hapisten kaçtı, saklanıyor")
	running = true
	say(["Özgürüm!", "Kaçıyorum!", "Beni yakalayamazsınız!"][randi() % 3], 2.5)
	G.log_event("%s hapisten KAÇTI!%s" % [nick, " Polis peşinde." if G.police_count() > 0 else " Adada saklanıyor."], Color("#ff8a65"))
	for o in G.agents:
		if o != self and o.landed and o.position.distance_to(position) < 400.0 and randf() < 0.5:
			o.say("Biri kaçıyor!", 2.0)

# ------------------------------------------------------------------ drawing
func _draw() -> void:
	if task == "goto":
		var gp := goal - position
		var tt := Time.get_ticks_msec() / 300.0
		Art.ellipse(self, gp, 10, 4, Color(0, 0, 0, 0.25))
		draw_line(gp, gp + Vector2(0, -30), Art.OL, 3.0)
		Art.poly_ol(self, PackedVector2Array([gp + Vector2(1, -30), gp + Vector2(18 + sin(tt) * 2, -24), gp + Vector2(1, -18)]), Color("#e53935"), 2.0)
	if selected:
		var n := 16
		for i in n:
			if i % 2 == 0:
				var a0 := TAU * i / n
				var a1 := TAU * (i + 1) / n
				draw_line(Vector2(cos(a0) * 24, sin(a0) * 8), Vector2(cos(a1) * 24, sin(a1) * 8), Color("#e53935"), 3.0)
	var off := Vector2(randf_range(-2, 2), 0) if hit_t > 0 else Vector2.ZERO
	draw_set_transform(off, 0, Vector2.ONE)
	if hit_t > 0:
		modulate = Color(1, 0.6, 0.6)
	elif sick > 0.0:
		modulate = Color(0.82, 1.0, 0.78)
	else:
		modulate = Color.WHITE
	Art.person(self, look())
	draw_set_transform(Vector2.ZERO, 0, Vector2.ONE)
	var top := -70.0
	if mode == "sleep":
		top = -36.0
		var z := fmod(Time.get_ticks_msec() / 900.0, 1.0)
		draw_string(ThemeDB.fallback_font, Vector2(14, -20 - z * 16), "Z", HORIZONTAL_ALIGNMENT_LEFT, -1, 12 + int(z * 6), Color(1, 1, 1, 1.0 - z))
	elif mode == "swim":
		top = -40.0
	if sleepwalking:
		var z2 := fmod(Time.get_ticks_msec() / 900.0, 1.0)
		draw_string(ThemeDB.fallback_font, Vector2(12, -62 - z2 * 16), "Z", HORIZONTAL_ALIGNMENT_LEFT, -1, 12 + int(z2 * 6), Color(1, 1, 1, 1.0 - z2))
	if task == "fight" and phase == "act":
		for i in 3:
			var a := Time.get_ticks_msec() / 200.0 + i * 2.1
			draw_circle(Vector2(cos(a) * 14 + facing * 12, -46 + sin(a) * 6), 2.5, Color("#ffd54a"))
	Art.pill(self, Vector2(0, top), nick, 13, Color("#fff4cf"), Color("#222"), TEAM_COL[team])
	var by := top - (34.0 if chief else 18.0)
	if G.mayor == nick and G.mayor != "":
		Art.pill(self, Vector2(0, by), "Belediye Başkanı", 10, Color("#ffb74d"), Color("#3a2a1a"))
		by -= 16.0
	if police:
		Art.pill(self, Vector2(0, by), "POLİS", 10, Color("#1e3a8a"), Color("#ffffff"))
		by -= 16.0
	if crime != "":
		Art.pill(self, Vector2(0, by), "ARANIYOR", 10, Color("#b71c1c"), Color("#ffffff"))
	if G.campaign_t > 0.0 and nick in G.candidates:
		Art.pill(self, Vector2(0, by - (16.0 if crime != "" else 0.0)), "ADAY", 10, Color("#8e24aa"), Color("#ffffff"))
	if chief:
		var cy := top - 16.0
		Art.poly_ol(self, PackedVector2Array([Vector2(-9, cy + 5), Vector2(-9, cy - 4), Vector2(-4.5, cy), Vector2(0, cy - 7), Vector2(4.5, cy), Vector2(9, cy - 4), Vector2(9, cy + 5)]), Color("#ffd54a"), 1.8)
	if jailed > 0.0:
		Art.pill(self, Vector2(0, top - 20), "HAPİSTE", 10, Color("#3a3442"), Color("#ffd54a"))
	if speech_t > 0.0:
		var font := ThemeDB.fallback_font
		var tw := font.get_string_size(speech, HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x
		var r := Rect2(-tw / 2 - 9, top - 46, tw + 18, 26)
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color.WHITE
		sb.border_color = Art.OL
		sb.set_border_width_all(2)
		sb.set_corner_radius_all(10)
		sb.draw(get_canvas_item(), r)
		draw_colored_polygon(PackedVector2Array([Vector2(-6, top - 21), Vector2(6, top - 21), Vector2(0, top - 13)]), Color.WHITE)
		draw_string(font, Vector2(-tw / 2, top - 28), speech, HORIZONTAL_ALIGNMENT_LEFT, -1, 13, Color("#222"))

# ------------------------------------------------------------------ save / load
func to_dict() -> Dictionary:
	var ph := ""
	if photo:
		ph = photo.get_meta("b64", "")
	var hidx := G.structures.find(house) if house and is_instance_valid(house) else -1
	var af := {}
	for k in aff:
		af[str(k)] = aff[k]
	return {"id": id, "nick": nick, "g": gender, "beard": beard, "shirt": shirt.to_html(), "pants": pants.to_html(),
		"skin": skin.to_html(), "hair": hair.to_html(), "hs": hair_style, "pers": pers, "team": team, "tv": 2, "chief": chief, "police": police, "crime": crime, "wheat": wheat, "ship": ship,
		"full": photo_full, "photo": ph, "health": health, "food": food, "water": water, "energy": energy, "joy": joy,
		"psych": psych, "temp": temp, "wood": wood, "stone": stone, "meat": meat, "house": hidx, "aff": af,
		"x": position.x, "y": position.y, "age": age, "jailed": jailed, "sick": sick, "leave": leave_goal, "travel": travel_goal}

func from_dict(d: Dictionary) -> void:
	id = int(d.id); nick = d.nick; gender = d.get("g", "m"); beard = d.get("beard", false)
	shirt = Color(d.shirt); pants = Color(d.pants); skin = Color(d.skin); hair = Color(d.hair)
	hair_style = int(d.hs); pers = d.pers; team = int(d.team); chief = bool(d.get("chief", false)); police = bool(d.get("police", false)); wheat = int(d.get("wheat", 0)); crime = str(d.get("crime", "")); ship = int(d.ship); photo_full = d.full
	if not d.has("tv") and team != 0:
		team = 1 if team == 2 else 2   # old colours: Mavi stays blue, the rest join Beyaz
	if d.photo != "":
		var img := Image.new()
		if img.load_png_from_buffer(Marshalls.base64_to_raw(d.photo)) == OK:
			photo = G.make_photo(img)
	health = d.health; food = d.food; water = float(d.get("water", 80.0)); energy = d.energy; joy = d.joy; psych = d.psych; temp = d.temp
	wood = int(d.wood); stone = int(d.stone); meat = int(d.meat); jailed = d.jailed; sick = float(d.get("sick", 0.0)); leave_goal = bool(d.get("leave", false)); travel_goal = bool(d.get("travel", false))
	for k in d.aff:
		aff[int(k)] = d.aff[k]
	position = Vector2(d.x, d.y)
	age = float(d.get("age", randf_range(18.0, 70.0)))   # older saves: everyone gets an age
	var hi := int(d.house)
	if hi >= 0 and hi < G.structures.size():
		house = G.structures[hi]
		house.owner_agent = self
	visible = true
	landed = true
	set_process(true)
	G.agents.append(self)
	finish()
