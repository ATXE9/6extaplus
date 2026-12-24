extends Node
## Global game state: island data, time, lists of things, path finding and event log.

signal logged(text: String, col: Color)
signal changed  # population etc.

const DAY_LEN := 300.0   # real seconds per game day at 1x
const AC := 40.0         # path-finding cell size

var WORLD := 4800.0
var CELL := 4.0
var N := 1200
var AN := 120
var terrain := PackedByteArray()
var info: Dictionary = {}
var astar := AStarGrid2D.new()

var hours := 7.5
var day := 1
var speed := 1.0
var agents: Array = []
var resources: Array = []
var structures: Array = []
var rabbits: Array = []
var world: Node2D
var main: Node
var next_id := 1
var history: Array = []
var weather := "Güneşli"
var weather_t := 200.0
var snow := 0.0
var town := Vector2.INF   # centre of the city on Ana Ada (chosen when the first building goes up)
const CITY_COST := 5      # wood for one city building
const CITY_ORDER := ["belediye", "cesme", "dukkan", "hastane", "firin", "pazar", "liman", "lamba", "dukkan", "kule", "pazar", "lamba", "firin", "dukkan",
	"cesme", "lamba", "kule", "dukkan", "pazar", "firin", "lamba", "dukkan", "kule", "pazar", "lamba", "dukkan"]
const CITY_ACC := {"liman": "limanı", "hastane": "hastaneyi", "belediye": "belediye binasını", "cesme": "çeşmeyi", "dukkan": "dükkanı", "firin": "fırını", "pazar": "pazar tezgahını", "lamba": "sokak lambasını", "kule": "saat kulesini"}
const CITY_NAMES := {"liman": "liman", "iskele": "iskele", "hastane": "hastane", "belediye": "belediye binası", "cesme": "çeşme", "dukkan": "dükkan", "firin": "fırın", "pazar": "pazar tezgahı", "lamba": "sokak lambası", "kule": "saat kulesi"}
var war_t := 0.0        # seconds of team war left (0 = peace)
var war_logged := false
var elect_next := 900.0   # seconds until the next election campaign (about 3 days)
var campaign_t := 0.0     # campaign time left (0 = no campaign)
var candidates: Array = []
var mayor := ""          # belediye başkanı (nick)
var req_type := ""       # building the mayor asked for
var req_t := 0.0         # how long the request has been waiting
var req_next := 150.0    # seconds until the mayor asks for the next one
var auto_arrive := true   # newcomers wash up on their own each day
var erupt_next := 400.0
var off: Array = []      # Volkan Adası parts turned off after a crash while drawing them
var drawn := {}          # first-draw breadcrumbs already written this run
var prev_boot := ""     # where the previous start stopped ("ok" = fine)

const WEATHER := {"Güneşli": 0.38, "Bulutlu": 0.24, "Yağmurlu": 0.18, "Fırtına": 0.07, "Karlı": 0.13}
# ---- seasons: each lasts SEASON_LEN days
const SEASON_LEN := 4
const SEASONS := ["İlkbahar", "Yaz", "Sonbahar", "Kış"]
const SEASON_WEATHER := [
	{"Güneşli": 0.40, "Bulutlu": 0.27, "Yağmurlu": 0.25, "Fırtına": 0.06, "Karlı": 0.02},
	{"Güneşli": 0.68, "Bulutlu": 0.17, "Yağmurlu": 0.08, "Fırtına": 0.07, "Karlı": 0.0},
	{"Güneşli": 0.26, "Bulutlu": 0.32, "Yağmurlu": 0.26, "Fırtına": 0.12, "Karlı": 0.04},
	{"Güneşli": 0.18, "Bulutlu": 0.24, "Yağmurlu": 0.08, "Fırtına": 0.08, "Karlı": 0.42}]
const SEASON_TEMP := [0.0, 12.0, -5.0, -14.0]
const SEASON_MSG := ["İlkbahar geldi! Çiçekler açıyor, her şey daha hızlı büyüyor.", "Yaz geldi! Sıcaklar başladı, su daha çok lazım.",
	"Sonbahar geldi! Yapraklar sararıyor, yağmurlar başlıyor.", "Kış geldi! Soğuklar ve kar başladı, tarlalar büyümüyor."]
const WEATHER_MSG := {"Güneşli": "Güneş açtı", "Bulutlu": "Hava bulutlandı", "Yağmurlu": "Yağmur başladı",
	"Fırtına": "Fırtına çıktı!", "Karlı": "Kar yağmaya başladı!"}

const NAMES_M := ["Ali", "Mehmet", "Can", "Emre", "Burak", "Kemal", "Murat", "Hakan", "Okan", "Serkan",
	"Tolga", "Cem", "Yusuf", "Kaan", "Arda", "Efe", "Mert", "Onur", "Barış", "Eren"]
const NAMES_F := ["Ayşe", "Zeynep", "Elif", "Selin", "Deniz", "Esra", "Merve", "Derya", "Gizem", "Buse",
	"İrem", "Ece", "Nehir", "Defne", "Sude", "Ela", "Melis", "Ceren", "Aslı", "Damla"]

const SAY := {
	"eat": ["Mmm, çok güzel!", "Karnım doydu.", "Bu meyveler harika!", "Oh be, açlıktan ölüyordum."],
	"hungry": ["Çok acıktım...", "Yiyecek bir şey lazım.", "Karnım guruldiyor!"],
	"wood": ["Odun topluyorum.", "Bu ağaç iyi yanar.", "Hep ben çalışıyorum!"],
	"stone": ["Taşlar ağırmış!", "Bu taş eve lazım."],
	"build": ["Evim yükseliyor!", "Biraz daha çivi...", "Burası benim yerim."],
	"house_done": ["Evim bitti!", "Sonunda bir evim var!"],
	"sleep": ["Çok yoruldum...", "İyi geceler.", "Zzz..."],
	"cold": ["Çok üşüyorum!", "Ateş yakmam lazım.", "Brr, hava soğudu."],
	"hot": ["Çok sıcak, yüzmeye gidiyorum!", "Serinlemem lazım."],
	"swim": ["Su buz gibi!", "Yüzmek harika!", "Wuhuu!"],
	"hello": ["Selam!", "Naber?", "Merhaba komşu!", "Nasılsın?"],
	"chat_good": ["Haha, çok komiksin!", "Seninle anlaşıyoruz.", "Takım olalım mı?", "Bu adada en iyi arkadaşım sensin.", "Dün gece yıldızlar çok güzeldi."],
	"chat_bad": ["Sen ne diyorsun ya?", "Benden uzak dur!", "Sana güvenmiyorum.", "Bana laf atma!", "Sinirimi bozuyorsun."],
	"attack": ["Al sana!", "Hesabını vereceksin!", "Sana gösteririm!", "Bu ada ikimize dar!"],
	"hurt": ["Ayy! Ne yapıyorsun?!", "İmdat!", "Bırak beni!", "Acıdı!"],
	"flee": ["Kaçmam lazım!", "Yardım edin!"],
	"hunt": ["Gel buraya tavşan!", "Akşam yemeği!"],
	"raft": ["Bu adadan kaçacağım!", "Sal yapıyorum, bekle beni dünya!"],
	"jail": ["Ben masumum!", "Çıkarın beni buradan!", "Bu haksızlık!"],
	"free": ["Özgürüm!", "Bir daha asla!"],
	"idle": ["Bu ada ne güzel.", "Hmm...", "Acaba yarın ne olacak?", "Kuşları duyuyor musun?", "Canım sıkıldı."],
	"bored": ["Kimse benimle konuşmuyor.", "Çok yalnızım..."],
	"joke": ["Neden balık konuşamaz? Ağzı su dolu!", "Bu adada tek eksik pizza!", "Tavşan bana göz kırptı!", "Haha, yüzüne bak!", "Ben bu adanın kralıyım!"],
	"steal": ["Kimse görmedi...", "Bunu ödünç alıyorum.", "Hehe."],
	"caught": ["Yakalandım!", "Ben almadım!", "Bir kere yaptım!"],
	"robbed": ["Hırsız! Odunumu geri ver!", "Seni gördüm!"],
	"heal": ["Dur, yaranı saralım.", "Geçmiş olsun!", "Biraz dinlen."],
	"give": ["Al, bu et senin.", "Aç kalma, al bunu."],
	"sleepwalk": ["Zzz... anne...", "Zzz... pizza...", "Zzz..."],
	"wake": ["Neredeyim ben?!", "Ne oldu? Uyuyordum!"],
	"snow": ["Kar yağıyor!", "Kardan adam yapalım!", "Brr, buz gibi!"],
	"rain": ["Islandım!", "Şu yağmura bak!", "Eve gitmem lazım."],
}

func _ready() -> void:
	pass

class Region:
	var idx := 0
	var name := ""
	var off := Vector2.ZERO
	var size := 0.0
	var cell := 4.0
	var n := 0
	var an := 0
	var terrain := PackedByteArray()
	var astar := AStarGrid2D.new()
	var info: Dictionary = {}
	var shore := PackedVector2Array()   # walkable spots next to fresh water

var regions: Array = []
var vinfo: Dictionary = {}

## Breadcrumb at the start (and end) of the first draw of a new kind of thing.
func first_draw(what: String, done := false) -> void:
	var k := what + ("+" if done else "")
	if drawn.has(k) or main == null or main.boot_ok_t <= 0.0:
		return
	drawn[k] = true
	main.boot("çiz:%s%s" % [what, " tamam" if done else ""])

func load_data() -> void:
	if not regions.is_empty():
		return
	var t0 := Time.get_ticks_msec()
	info = JSON.parse_string(FileAccess.get_file_as_string("res://data/island.json"))
	WORLD = info.world
	CELL = info.cell
	N = int(info.n)
	AN = int(WORLD / AC)
	var a := _region(0, "Ana Ada", "res://data/terrain.bin", info, Vector2.ZERO, WORLD, CELL, N)
	terrain = a.terrain
	astar = a.astar
	vinfo = JSON.parse_string(FileAccess.get_file_as_string("res://data/v_island.json"))
	_region(1, vinfo.name, "res://data/v_terrain.bin", vinfo, Vector2(vinfo.off[0], vinfo.off[1]), vinfo.size, vinfo.cell, int(vinfo.n))
	if OS.is_debug_build(): print("load_data %d ms (at %d)" % [Time.get_ticks_msec() - t0, Time.get_ticks_msec()])

func _region(idx: int, nm: String, bin: String, inf: Dictionary, off: Vector2, size: float, cell: float, n: int) -> Region:
	var r := Region.new()
	r.idx = idx
	r.name = nm
	r.off = off
	r.size = size
	r.cell = cell
	r.n = n
	r.info = inf
	var f := FileAccess.open(bin, FileAccess.READ)
	r.terrain = f.get_buffer(f.get_length())
	r.an = int(size / AC)
	var st := r.astar
	st.region = Rect2i(0, 0, r.an, r.an)
	st.cell_size = Vector2(AC, AC)
	st.offset = off + Vector2(AC / 2, AC / 2)
	st.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	st.default_compute_heuristic = AStarGrid2D.HEURISTIC_EUCLIDEAN
	st.update()
	regions.append(r)
	for j in r.an:
		for i in r.an:
			var t := _tile_in(r, off + Vector2((i + 0.5) * AC, (j + 0.5) * AC))
			if t == 0 or t == 8:
				st.set_point_solid(Vector2i(i, j), true)
			elif t == 4:
				st.set_point_weight_scale(Vector2i(i, j), 5.0)
			elif t == 9:
				st.set_point_weight_scale(Vector2i(i, j), 25.0)
			if t in [1, 2, 3, 5, 6]:
				var c := off + Vector2((i + 0.5) * AC, (j + 0.5) * AC)
				for d in [Vector2(30, 0), Vector2(-30, 0), Vector2(0, 30), Vector2(0, -30)]:
					if _tile_in(r, c + d) == 4:
						r.shore.append(c)
						break
	return r

## "Malzemeleri yenile": every tree, bush and rock grows back.
func renew_resources() -> void:
	for r in resources:
		# trees cut down for city buildings stay gone: the town is kept
		if is_instance_valid(r) and not r.has_meta("cleared"):
			r.renew()
	log_event("Ada yenilendi: ağaçlar, çalılar ve taşlar geri geldi!", Color("#b9fbc0"))

# ------------------------------------------------------------------ earthquake
var quake_next := 1500.0   # game seconds until the next one (about 5 days)
var quake_t := 0.0         # real seconds of shaking left
var quake_mag := 0.0

func quake_tick(dt: float, real_dt: float) -> void:
	if quake_t > 0.0:
		quake_t -= real_dt
		main.shake = maxf(main.shake, 3.0 + quake_mag * 2.2 * clampf(quake_t / 2.0, 0.3, 1.0))
	quake_next -= dt
	if quake_next <= 0.0:
		quake_next = randf_range(6.0, 9.0) * DAY_LEN
		earthquake(snappedf(randf_range(4.2, 7.4), 0.1))

func earthquake(mag: float) -> void:
	quake_mag = mag
	quake_t = 4.0 + (mag - 4.0) * 1.2
	var k := clampf((mag - 4.0) / 3.5, 0.0, 1.0)
	log_event("DEPREM! Büyüklük %.1f, ada sallanıyor!" % mag, Color("#ffab40"))
	var hit := 0
	var fell := 0
	var hurt := 0
	var dmg_list := []
	for s in structures.duplicate():
		if not is_instance_valid(s) or not s.done() or not (s.kind == "house" or s.kind == "city") or s.note == "iskele":
			continue
		if randf() < 0.12 + 0.55 * k:
			s.bhp -= randf_range(0.2, 0.55) * (0.4 + k)
			hit += 1
			if s.bhp <= 0.0:
				fell += 1
				for a in agents:
					if a.landed and a.position.distance_to(s.position) < 110.0:
						a.health -= randf_range(25.0, 45.0)
						a.cause = "depremde enkaz altında kaldı"
						hurt += 1
						log_event("%s enkaz altında kaldı!" % a.nick, Color("#ff8a65"))
				s.destroy("%s depremde yıkıldı!" % place_name(s))
			else:
				s.refresh_look()
				dmg_list.append(s)
	for r in resources:
		if is_instance_valid(r) and r.amount > 0 and not r.is_food_kind() and r.kind != "rock" and randf() < 0.05 * k:
			r.amount = 0
			r.queue_redraw()
	if dmg_list.size() > 0 and randf() < 0.25 + 0.2 * k:
		ignite(dmg_list[randi() % dmg_list.size()], " Depremden sonra yangın çıktı.")
	if mag >= 5.8 and erupt_next > 20.0:
		erupt_next = 20.0   # the volcano wakes up
	for a in agents:
		if not a.landed or a.jailed > 0.0:
			continue
		a.joy -= 6.0 + 10.0 * k
		a.psych -= 4.0 + 8.0 * k
		if a.task in ["fight", "travel", "knocked", "jail", "firefight"]:
			continue
		a.finish()
		a.begin("wander", null, random_land_near(a.position, 220.0, [1, 2, 5]), "Depremden kaçıyor")
		a.running = true
		if randf() < 0.6: a.say(["Deprem!", "Yer sallanıyor!", "Açık alana çıkın!", "İmdat!"][randi() % 4], 2.0)
	var sum := "Depremde %d bina hasar gördü" % hit
	if fell > 0: sum += ", %d bina yıkıldı" % fell
	if hurt > 0: sum += ", %d kişi yaralandı" % hurt
	log_event(sum + "." if hit > 0 else "Deprem atlatıldı, hasar yok.", Color("#ffcc80"))

func damaged_near(p: Vector2):
	var best = null
	var bd := 3000.0
	for s in structures:
		if is_instance_valid(s) and s.bhp < 0.99 and s.fire <= 0.0 and s.done() and (s.kind == "city" or (s.kind == "house" and s.owner_name != "")) and region_at(s.position) == region_at(p):
			var d: float = s.position.distance_to(p)
			if d < bd:
				bd = d
				best = s
	return best

# ------------------------------------------------------------------ teams
func chief_of(team: int):
	for a in agents:
		if a.team == team and a.chief:
			return a
	return null

## Every team with members has exactly one president.
func fix_chiefs() -> void:
	for tm in [1, 2]:
		var found = null
		for a in agents:
			if a.team != tm:
				continue
			if a.chief:
				if found: a.chief = false
				else: found = a
		if found == null:
			var best = null
			for a in agents:
				if a.team == tm and a.jailed <= 0.0 and (best == null or a.psych + a.health > best.psych + best.health):
					best = a
			if best:
				best.chief = true
				log_event("%s, %s takımın başkanı oldu" % [best.nick, Agent.TEAMS[tm]], Agent.TEAM_COL[tm] if tm == 1 else Color("#eeeeee"))
				best.queue_redraw()
	for a in agents:
		if a.team == 0:
			a.chief = false

func team_size(tm: int, able := false) -> int:
	var n := 0
	for a in agents:
		if a.team == tm and a.landed and a.jailed <= 0.0 and (not able or (a.health > 30.0 and a.task != "knocked")):
			n += 1
	return n

func start_war(by) -> bool:
	if war_t > 0.0:
		return false
	if team_size(1) == 0 or team_size(2) == 0:
		log_event("Savaş için iki takımda da kişi olmalı", Color("#ff8a80"))
		return false
	war_t = 150.0
	var other: String = Agent.TEAMS[2 if by.team == 1 else 1]
	log_event("SAVAŞ! %s takımın başkanı %s, %s takıma savaş açtı!" % [Agent.TEAMS[by.team], by.nick, other], Color("#ff5252"))
	by.say("Savaş başlasın! Saldırın!", 3.0)
	for a in agents:
		if a.team != 0 and a.landed and a.jailed <= 0.0 and not a.task in ["knocked", "jail"]:
			a.ordered = false
			a.finish()
			a.decide()
		elif a.team == 0 and randf() < 0.5:
			a.say(["Ben karışmam!", "Takımsızım, beni bırakın!", "Yine mi savaş..."][randi() % 3])
	return true

func end_war(reason := "") -> void:
	if war_t <= 0.0:
		return
	war_t = 0.0
	var s1: int = team_size(1, true)
	var s2: int = team_size(2, true)
	var txt := "Savaş bitti! "
	var win := 0
	if s1 > s2: win = 1
	elif s2 > s1: win = 2
	if reason != "":
		txt += reason + " "
	txt += ("Berabere!" if win == 0 else "%s takım kazandı! (%d - %d ayakta)" % [Agent.TEAMS[win], maxi(s1, s2), mini(s1, s2)])
	log_event(txt, Color("#ffd54a"))
	for a in agents:
		if a.team == 0:
			continue
		if a.task == "fight" and is_instance_valid(a.tgt) and a.tgt.team != 0 and a.tgt.team != a.team:
			a.finish()
		if win == a.team:
			a.joy += 20.0
			a.psych += 8.0
			if a.chief: a.say("Zafer bizim!", 3.0)
		elif win != 0:
			a.joy -= 15.0
			a.psych -= 8.0

func war_tick(dt: float) -> void:
	if war_t <= 0.0:
		return
	war_t -= dt
	if team_size(1, true) == 0 or team_size(2, true) == 0:
		end_war("Bir takımda ayakta kimse kalmadı.")
	elif war_t <= 0.0:
		war_t = 0.01
		end_war()

# ------------------------------------------------------------------ city
const PLOT := Vector2(150, 140)

## Trees and bushes standing where a city building goes are cut down.
func clear_plot(q: Vector2) -> void:
	for r in resources:
		if not is_instance_valid(r):
			continue
		var d: Vector2 = r.position - q
		if absf(d.x) < 75.0 and d.y > -55.0 and d.y < 115.0:
			r.amount = 0
			r.visible = false
			r.set_meta("cleared", true)

func _plot_free(q: Vector2, _occ := {}) -> bool:
	if region_at(q) != 0:
		return false
	for d in [Vector2.ZERO, Vector2(-55, -20), Vector2(55, -20), Vector2(-55, 30), Vector2(55, 30)]:
		if not tile(q + d) in [1, 2, 3, 5]:
			return false
	if q.distance_to(main.jail_pos) < 280.0:
		return false
	for s in structures:
		if is_instance_valid(s) and s.position.distance_to(q) < 100.0:
			return false
	return true

func _occupancy() -> Dictionary:
	return {}

## Plot spots around the town centre, nearest first.
func _plots(c: Vector2) -> Array:
	var out := []
	for j in range(-4, 5):
		for i in range(-4, 5):
			out.append(c + Vector2(i * PLOT.x, j * PLOT.y))
	out.sort_custom(func(a, b): return a.distance_squared_to(c) < b.distance_squared_to(c))
	return out

func _choose_town(occ: Dictionary) -> void:
	var r: Region = regions[0]
	var best := Vector2.INF
	var bs := -1
	var tried := 0
	for k in 1500:
		if tried >= 40:
			break
		var c := r.off + Vector2(randf_range(500, r.size - 500), randf_range(500, r.size - 500))
		if not tile(c) in [1, 2, 5] or not _plot_free(c, occ):
			continue
		tried += 1
		var n := 0
		for q in _plots(c):
			if _plot_free(q, occ): n += 1
		if n > bs:
			bs = n
			best = c
	town = best

## Where the next city building goes (INF if the city is full or no room).
func next_city_plot() -> Vector2:
	var occ := _occupancy()
	if town == Vector2.INF:
		_choose_town(occ)
		if town == Vector2.INF:
			return town
	for q in _plots(town):
		for d in [Vector2.ZERO, Vector2(40, 0), Vector2(-40, 0), Vector2(0, 35), Vector2(0, -35)]:
			if _plot_free(q + d, occ):
				return q + d
	return Vector2.INF

func city_count() -> int:
	var n := 0
	for s in structures:
		if is_instance_valid(s) and s.kind == "city" and s.note != "iskele":
			n += 1
	return n

# ------------------------------------------------------------------ shops
const SHOP_ITEM := {"firin": "ekmek", "pazar": "elma", "dukkan": "şişe su"}
const SHOP_PRICE := {"firin": 2, "pazar": 1, "dukkan": 1}
const SHOP_MAX := 8

func is_shop(s) -> bool:
	return is_instance_valid(s) and s.kind == "city" and SHOP_ITEM.has(s.note) and s.done()

func shop_owner(s):
	if s.owner_name == "":
		return null
	if s.owner_agent != null and is_instance_valid(s.owner_agent) and not s.owner_agent.dead and s.owner_agent.nick == s.owner_name and agents.has(s.owner_agent):
		return s.owner_agent
	for a in agents:
		if a.nick == s.owner_name:
			s.owner_agent = a
			return a
	s.owner_agent = null
	return null

func shop_of(a):
	for s in structures:
		if is_shop(s) and s.owner_name == a.nick:
			return s
	return null

## Nearest shop selling one of the given types with stock, that a's wood can pay for.
func shop_for(a, types: Array):
	var best = null
	var bd := 3000.0
	for s in structures:
		if not is_shop(s) or not s.note in types or s.stock <= 0 or s.owner_name == a.nick:
			continue
		if a.wood < SHOP_PRICE[s.note] or region_at(s.position) != region_at(a.position):
			continue
		var d: float = s.position.distance_to(a.position)
		if d < bd:
			bd = d
			best = s
	return best

func shop_title(s) -> String:
	var nm: String = {"firin": "Fırını", "pazar": "Pazarı", "dukkan": "Dükkanı"}[s.note]
	return (gen(s.owner_name) + " " + nm) if s.owner_name != "" else ("Sahipsiz " + nm.left(nm.length() - 1).to_lower())

## "Ali'nin Fırınından" / "sahipsiz fırından"
func shop_from(s) -> String:
	if s.owner_name != "":
		return gen(s.owner_name) + " " + {"firin": "Fırınından", "pazar": "Pazarından", "dukkan": "Dükkanından"}[s.note]
	return {"firin": "sahipsiz fırından", "pazar": "sahipsiz pazardan", "dukkan": "sahipsiz dükkandan"}[s.note]

## "Ali'nin Fırınına" / "sahipsiz fırına"
func shop_to(s) -> String:
	if s.owner_name != "":
		return gen(s.owner_name) + " " + {"firin": "Fırınına", "pazar": "Pazarına", "dukkan": "Dükkanına"}[s.note]
	return {"firin": "sahipsiz fırına", "pazar": "sahipsiz pazara", "dukkan": "sahipsiz dükkana"}[s.note]

func next_city_type() -> String:
	if req_type != "" and city_count() > 0:
		return req_type
	var t: String = CITY_ORDER[city_count() % CITY_ORDER.size()]
	if t == "liman" and _has_city("liman"):
		t = "dukkan"
	return t

func _has_city(t: String) -> bool:
	for s in structures:
		if is_instance_valid(s) and s.kind == "city" and s.note == t:
			return true
	return false

# ------------------------------------------------------------------ port
## Ana Ada's beach spot that faces Volkan Adası.
func port_arrival(ri: int) -> Array:
	var other := island_center(1 - ri)
	var best: Array = regions[ri].info.arrivals[0]
	for a in regions[ri].info.arrivals:
		if Vector2(a[0], a[1]).distance_to(other) < Vector2(best[0], best[1]).distance_to(other):
			best = a
	return best

func island_center(ri: int) -> Vector2:
	var r: Region = regions[ri]
	return r.off + Vector2(r.size / 2, r.size / 2)

func port_site(ri: int) -> Vector2:
	var a := port_arrival(ri)
	var p := Vector2(a[0], a[1])
	var d := Vector2(a[2], a[3])
	for k in 12:
		var q := p - d * (40.0 + k * 10.0)
		if tile(q) in [1, 2, 3, 5, 6]:
			return q
	return p

## Finished port (liman / iskele) on this island, or null.
func port_in(ri: int):
	for s in structures:
		if is_instance_valid(s) and s.kind == "city" and (s.note == "liman" or s.note == "iskele") and s.done() and region_at(s.position) == ri:
			return s
	return null

func open_ferry() -> void:
	if port_in(1) == null:
		var s = main.add_structure("city", port_site(1), null)
		s.note = "iskele"
		s.progress = 1.0
	log_event("Liman açıldı! Artık Volkan Adası'na feribot var", Color("#81d4fa"))

# ------------------------------------------------------------------ fields
func field_of(a):
	for s in structures:
		if is_instance_valid(s) and s.kind == "field" and s.owner_name == a.nick:
			return s
	return null

func field_count() -> int:
	var n := 0
	for s in structures:
		if is_instance_valid(s) and s.kind == "field": n += 1
	return n

func field_site(near: Vector2) -> Vector2:
	for k in 40:
		var q := random_land_near(near, 340.0, [1, 2, 5])
		if q == near or region_at(q) != region_at(near):
			continue
		var ok := q.distance_to(main.jail_pos) > 280.0
		for d in [Vector2(-60, -25), Vector2(60, -25), Vector2(-60, 30), Vector2(60, 30)]:
			if not tile(q + d) in [1, 2, 3, 5]:
				ok = false
		for s in structures:
			if is_instance_valid(s) and s.position.distance_to(q) < 140.0:
				ok = false
		if ok:
			return q
	return Vector2.INF

func bakery_near(p: Vector2):
	var best = null
	var bd := 4000.0
	for s in structures:
		if is_shop(s) and s.note == "firin" and region_at(s.position) == region_at(p):
			var d: float = s.position.distance_to(p)
			if d < bd:
				bd = d
				best = s
	return best

# ------------------------------------------------------------------ fire
var fire_check := 1.0

func can_burn(s) -> bool:
	if not is_instance_valid(s) or not s.done():
		return false
	if s.kind == "house":
		return true
	return s.kind == "city" and not s.note in ["cesme", "lamba", "iskele"]

func burning_near(p: Vector2, r: float):
	var best = null
	var bd := r
	for s in structures:
		if is_instance_valid(s) and s.fire > 0.0 and region_at(s.position) == region_at(p):
			var d: float = s.position.distance_to(p)
			if d < bd:
				bd = d
				best = s
	return best

func place_name(s) -> String:
	if s.kind == "house":
		return (gen(s.owner_name) + " evi") if s.owner_name != "" else "Terk edilmiş bir ev"
	if is_shop(s):
		return shop_title(s)
	return CITY_NAMES.get(s.note, "bina").capitalize()

## Accusative: "Ali'nin evini", "Belediye binasını", "Ece'nin Fırınını"
func place_acc(s) -> String:
	if s.kind == "house":
		return (gen(s.owner_name) + " evini") if s.owner_name != "" else "terk edilmiş bir evi"
	if is_shop(s):
		if s.owner_name == "":
			return {"firin": "sahipsiz fırını", "pazar": "sahipsiz pazarı", "dukkan": "sahipsiz dükkanı"}[s.note]
		return gen(s.owner_name) + " " + {"firin": "Fırınını", "pazar": "Pazarını", "dukkan": "Dükkanını"}[s.note]
	return CITY_ACC.get(s.note, "binayı")

func ignite(s, why := "") -> void:
	if not can_burn(s) or s.fire > 0.0:
		return
	s.fire = 0.25
	if s.has_meta("out"): s.remove_meta("out")
	s.set_process(true)
	log_event("YANGIN! %s yanıyor!%s" % [place_name(s), why], Color("#ff7043"))

## Now and then a building catches fire; storms make it likelier, rain and snow rarer.
func fire_tick(dt: float) -> void:
	fire_check -= dt
	if fire_check > 0.0:
		return
	fire_check = 1.0
	var list := structures.filter(func(s): return can_burn(s))
	if list.size() < 4 or burning_near(island_center(0), 99999.0) != null:
		return
	var p := 0.33 / DAY_LEN   # checked once a game second: about one fire every three days
	if weather == "Fırtına": p *= 4.0
	elif weather == "Yağmurlu": p *= 0.2
	elif weather == "Karlı": p *= 0.3
	elif weather == "Güneşli": p *= 1.4
	if randf() < p:
		ignite(list[randi() % list.size()], " (fırtınada yıldırım düştü)" if weather == "Fırtına" else "")


# ------------------------------------------------------------------ hospital
func hospital_near(p: Vector2):
	var best = null
	var bd := 3500.0
	for s in structures:
		if is_instance_valid(s) and s.kind == "city" and s.note == "hastane" and s.done() and region_at(s.position) == region_at(p):
			var d: float = s.position.distance_to(p)
			if d < bd:
				bd = d
				best = s
	return best

# ------------------------------------------------------------------ police
var police_t := 5.0
func police_count() -> int:
	var n := 0
	for a in agents:
		if a.police: n += 1
	return n

func make_police(a, by_mayor := true) -> void:
	a.police = true
	a.crime = ""
	var m = mayor_agent()
	if by_mayor and m and m != a:
		log_event("Başkan %s, %s polis yaptı" % [m.nick, acc(a.nick)], Color("#90caf9"))
	else:
		log_event("%s artık polis" % a.nick, Color("#90caf9"))
	a.say("Adada düzeni ben sağlayacağım!", 2.5)
	a.queue_redraw()

## The mayor keeps about one officer for every five people.
func _police_tick(dt: float) -> void:
	police_t -= dt
	if police_t > 0.0:
		return
	police_t = 30.0
	var m = mayor_agent()
	if m == null or not _belediye_done():
		return
	if police_count() >= maxi(1, agents.size() / 5):
		return
	var best = null
	var bs := -INF
	for a in agents:
		if a == m or a.police or a.jailed > 0.0 or a.crime != "" or a.pers in ["Hırsız", "Deli", "Korkak"] or not a.landed:
			continue
		var sc: float = m.aff.get(a.id, 0.0) + a.health * 0.2 + (20.0 if a.pers in ["Agresif", "Çalışkan"] else 0.0)
		if sc > bs:
			bs = sc
			best = a
	if best:
		make_police(best)

## Someone saw a crime: police will come for them.
func report(a, what: String) -> void:
	if a.police or a.jailed > 0.0 or police_count() == 0:
		return
	if a.crime == "cinayet":
		return
	a.crime = what
	log_event("%s aranıyor (%s)" % [a.nick, what], Color("#90caf9"))

# ------------------------------------------------------------------ election
func start_campaign() -> bool:
	if campaign_t > 0.0:
		return false
	var m = mayor_agent()
	var pool := []
	for a in agents:
		if a.landed and a.jailed <= 0.0 and region_at(a.position) == 0 and a != m:
			var sc := 0.0
			for o in agents:
				if o != a: sc += o.aff.get(a.id, 0.0)
			if a.pers in ["Sosyal", "Agresif", "Şakacı"]: sc += 40.0
			pool.append([sc + randf_range(0, 60), a.nick])
	if pool.is_empty():
		elect_next = 300.0
		return false
	pool.sort_custom(func(x, y): return x[0] > y[0])
	candidates = []
	if m: candidates.append(m.nick)
	for i in mini(2 if agents.size() > 5 else 1, pool.size()):
		candidates.append(pool[i][1])
	campaign_t = 200.0
	log_event("SEÇİM KAMPANYASI başladı! Adaylar: %s" % ", ".join(candidates), Color("#ce93d8"))
	return true

func end_election() -> void:
	campaign_t = 0.0
	var votes := {}
	for c in candidates:
		votes[c] = 0
	var by_nick := {}
	for a in agents:
		by_nick[a.nick] = a
	for a in agents:
		if a.jailed > 0.0 or not a.landed:
			continue
		if a.nick in candidates:
			votes[a.nick] += 1
			continue
		var best := ""
		var bv := -INF
		for c in candidates:
			if not by_nick.has(c): continue
			var v: float = a.aff.get(by_nick[c].id, 0.0) + (5.0 if c == mayor else 0.0)
			if v > bv:
				bv = v
				best = c
		if best != "":
			votes[best] += 1
	var order := candidates.filter(func(c): return by_nick.has(c))
	if order.is_empty():
		candidates = []
		elect_next = 600.0
		return
	order.sort_custom(func(x, y): return votes[x] > votes[y] or (votes[x] == votes[y] and x == mayor))
	var win: String = order[0]
	var parts := []
	for c in order:
		parts.append("%s %d oy" % [c, votes[c]])
	var again := win == mayor
	log_event("Seçim bitti! %s. %s" % [", ".join(parts), ("%s yeniden belediye başkanı!" if again else "Yeni belediye başkanı %s!") % win], Color("#ce93d8"))
	if not again:
		mayor = win
		req_type = ""
		req_next = 150.0
	for c in order:
		var a = by_nick[c]
		if c == win:
			a.joy += 25.0
			a.psych += 10.0
			a.say("Teşekkürler ada halkı!", 3.0)
		else:
			a.joy -= 15.0
			a.say(["Hile var!", "Bir dahaki sefere...", "Halk beni anlamadı!"][randi() % 3], 2.5)
	candidates = []
	elect_next = randf_range(800.0, 1000.0)

# ------------------------------------------------------------------ mayor
func mayor_agent():
	if mayor == "":
		return null
	for a in agents:
		if a.nick == mayor:
			return a
	return null

func _belediye_done() -> bool:
	for s in structures:
		if is_instance_valid(s) and s.kind == "city" and s.note == "belediye" and s.done():
			return true
	return false

## The mayor asks the town for a new building.
func mayor_request(typ := "") -> void:
	var m = mayor_agent()
	if m == null:
		return
	if typ == "":
		var have := {}
		for s in structures:
			if is_instance_valid(s) and s.kind == "city":
				have[s.note] = have.get(s.note, 0) + 1
		var pool := ["firin", "pazar", "dukkan", "cesme", "lamba", "kule", "hastane"]
		if port_in(0) == null and not _has_city("liman"):
			pool.append("liman")
			have["liman"] = -1
		pool.sort_custom(func(a, b): return have.get(a, 0) < have.get(b, 0))
		typ = pool[randi() % 3]   # one of the three rarest
	req_type = typ
	req_t = 0.0
	log_event("Belediye başkanı %s: \"Şehre bir %s yapılsın!\"" % [m.nick, CITY_NAMES[typ]], Color("#ffb74d"))
	m.say("Şehre bir %s lazım!" % CITY_NAMES[typ], 3.0)

func mayor_tick(dt: float) -> void:
	if city_count() == 0:
		return
	_police_tick(dt)
	if campaign_t > 0.0:
		campaign_t -= dt
		if campaign_t <= 0.0:
			end_election()
	elif mayor_agent() != null:
		elect_next -= dt
		if elect_next <= 0.0:
			start_campaign()
	var m = mayor_agent()
	if m == null:
		if not _belediye_done():
			return
		# elect a new mayor: the most liked person on Ana Ada
		var best = null
		var bs := -INF
		for a in agents:
			if region_at(a.position) != 0 or a.jailed > 0.0 or not a.landed:
				continue
			var sc := 0.0
			for o in agents:
				if o != a: sc += o.aff.get(a.id, 0.0)
			if sc > bs:
				bs = sc
				best = a
		if best:
			var old := mayor
			mayor = best.nick
			req_type = ""
			req_next = 120.0
			log_event(("%s yeni belediye başkanı seçildi!" if old != "" else "%s belediye başkanı seçildi!") % best.nick, Color("#ffb74d"))
			best.say("Bu şehri büyüteceğiz!", 3.0)
		return
	if req_type != "":
		req_t += dt
		if req_t > 420.0:
			log_event("Kimse başkanın istediği %s yapmadı" % CITY_NAMES[req_type], Color("#bcaaa4"))
			m.say("Kimse beni dinlemiyor!", 2.5)
			m.joy -= 10.0
			req_type = ""
			req_next = randf_range(200.0, 320.0)
		return
	req_next -= dt
	if req_next <= 0.0:
		req_next = randf_range(200.0, 320.0)   # about once a game day
		mayor_request()

## Each new day the island wears out a little: some trees dry up, some bushes run empty.
func wear_resources() -> void:
	for r in resources:
		if not is_instance_valid(r) or r.amount <= 0:
			continue
		var ch := 0.06 if r.is_food_kind() else 0.035
		if randf() < ch:
			r.amount = maxi(0, r.amount - 1 - randi() % 2)
			r.queue_redraw()

## Left / total of each kind of material, for the events window.
func resource_counts() -> Dictionary:
	var c := {"wood": [0, 0], "stone": [0, 0], "food": [0, 0]}
	for r in resources:
		if not is_instance_valid(r) or r.has_meta("cleared"):
			continue
		var k := "food" if r.is_food_kind() else ("stone" if r.kind in ["rock", "obsidian"] else "wood")
		c[k][0] += r.amount
		c[k][1] += r.max_amount
	return c

## Closest place to drink fresh water on the same island (INF if none).
func nearest_water(p: Vector2) -> Vector2:
	var ri := region_at(p)
	if ri < 0:
		return Vector2.INF
	var best := Vector2.INF
	var bd := INF
	for q in regions[ri].shore:
		var d: float = q.distance_squared_to(p)
		if d < bd:
			bd = d
			best = q
	for s in structures:   # city fountains count as water
		if is_instance_valid(s) and s.kind == "city" and s.note == "cesme" and s.done() and region_at(s.position) == ri:
			var q: Vector2 = s.position + Vector2(0, 30)
			var d: float = q.distance_squared_to(p)
			if d < bd:
				bd = d
				best = q
	return best

func region_at(p: Vector2) -> int:
	for r in regions:
		if p.x >= r.off.x and p.y >= r.off.y and p.x < r.off.x + r.size and p.y < r.off.y + r.size:
			return r.idx
	return -1

func region_name(p: Vector2) -> String:
	var i := region_at(p)
	return regions[i].name if i >= 0 else "Deniz"

func arrivals_for(p: Vector2) -> Array:
	var i := maxi(0, region_at(p))
	return regions[i].info.arrivals

func nearest_arrival(p: Vector2) -> Array:
	var list := arrivals_for(p)
	var best: Array = list[0]
	for a in list:
		if Vector2(a[0], a[1]).distance_to(p) < Vector2(best[0], best[1]).distance_to(p):
			best = a
	return best

func _tile_in(r: Region, p: Vector2) -> int:
	var i := int((p.x - r.off.x) / r.cell)
	var j := int((p.y - r.off.y) / r.cell)
	if i < 0 or j < 0 or i >= r.n or j >= r.n:
		return 0
	return r.terrain[j * r.n + i]

func tile(p: Vector2) -> int:
	var i := region_at(p)
	if i < 0:
		return 0
	return _tile_in(regions[i], p)

func walkable(p: Vector2) -> bool:
	var t := tile(p)
	return t != 0 and t != 8

func is_water(p: Vector2) -> bool:
	return tile(p) == 4

func is_lava(p: Vector2) -> bool:
	return tile(p) == 9

func _free_cell(r: Region, c: Vector2i) -> Vector2i:
	c = c.clamp(Vector2i.ZERO, Vector2i(r.an - 1, r.an - 1))
	if not r.astar.is_point_solid(c):
		return c
	for rr in range(1, 6):
		for dy in range(-rr, rr + 1):
			for dx in range(-rr, rr + 1):
				var q := c + Vector2i(dx, dy)
				if q.x >= 0 and q.y >= 0 and q.x < r.an and q.y < r.an and not r.astar.is_point_solid(q):
					return q
	return c

func find_path(from: Vector2, to: Vector2) -> PackedVector2Array:
	if from.distance_to(to) < AC * 1.5:
		return PackedVector2Array([to])
	var ri := region_at(from)
	if ri < 0 or ri != region_at(to):
		return PackedVector2Array([to])
	var r: Region = regions[ri]
	var a := _free_cell(r, Vector2i((from - r.off) / AC))
	var b := _free_cell(r, Vector2i((to - r.off) / AC))
	var p := r.astar.get_point_path(a, b)
	if p.is_empty():
		return PackedVector2Array([to])
	if p.size() > 1:
		p.remove_at(0)
	p[p.size() - 1] = to if walkable(to) or is_water(to) else p[p.size() - 1]
	return p

func temp_offset() -> float:
	return {"Yağmurlu": -12.0, "Fırtına": -18.0, "Karlı": -30.0, "Bulutlu": -4.0}.get(weather, 0.0) + SEASON_TEMP[season()]

func season() -> int:
	return int(maxi(0, day - 1) / SEASON_LEN) % 4

func season_name() -> String:
	return SEASONS[season()]

func season_days_left() -> int:
	return SEASON_LEN - (maxi(0, day - 1) % SEASON_LEN)

## How fast plants grow this season.
func grow_rate() -> float:
	return [1.4, 1.0, 0.7, 0.0][season()]

func rainy() -> bool:
	return weather == "Yağmurlu" or weather == "Fırtına"

func next_weather() -> void:
	var r := randf()
	var acc := 0.0
	var w := "Güneşli"
	var table: Dictionary = SEASON_WEATHER[season()]
	for k in table:
		acc += table[k]
		if r <= acc:
			w = k
			break
	weather_t = randf_range(3.0, 7.0) * DAY_LEN / 24.0
	if w != weather:
		weather = w
		log_event(WEATHER_MSG[w], Color("#bfe3ff"))

func is_night() -> bool:
	return hours < 6.0 or hours >= 20.5

func clock() -> String:
	return "%02d:%02d" % [int(hours), int(fmod(hours, 1.0) * 60.0)]

func say_line(kind: String) -> String:
	var a: Array = SAY.get(kind, ["..."])
	return a[randi() % a.size()]

func log_event(text: String, col := Color.WHITE) -> void:
	history.append([text, col, day, clock()])
	if history.size() > 80:
		history.pop_front()
	logged.emit(text, col)
	if main and main.args.has("print"):
		print("[G%d %s] %s" % [day, clock(), text])

func random_land_near(p: Vector2, r: float, tiles := [1, 2, 3, 5, 6]) -> Vector2:
	for i in 40:
		var q := p + Vector2(randf_range(-r, r), randf_range(-r, r))
		var ri := region_at(p)
		if ri >= 0:
			var rg: Region = regions[ri]
			q = q.clamp(rg.off + Vector2(50, 50), rg.off + Vector2(rg.size - 50, rg.size - 50))
		if tile(q) in tiles:
			return q
	return p

func water_near(p: Vector2, r: float) -> Vector2:
	var best := Vector2.INF
	for i in 120:
		var q := p + Vector2(randf_range(-r, r), randf_range(-r, r))
		if tile(q) == 4 and q.distance_to(p) < best.distance_to(p):
			best = q
	return best

func nearest(list: Array, p: Vector2, maxd: float, ok: Callable) -> Variant:
	var best = null
	var bd := maxd
	var rp := region_at(p)
	for o in list:
		if not is_instance_valid(o):
			continue
		var d: float = o.position.distance_to(p)
		if d < bd and region_at(o.position) == rp and ok.call(o):
			bd = d
			best = o
	return best

func unused_name(g: String) -> String:
	var names: Array = NAMES_F if g == "f" else NAMES_M
	var used := {}
	for a in agents:
		used[a.nick] = true
	if world:
		for c in world.get_children():
			if c is Agent:
				used[c.nick] = true
	var pool := []
	for n in names:
		if not used.has(n):
			pool.append(n)
	if pool.is_empty():
		return names[randi() % names.size()] + " " + str(randi() % 90 + 10)
	return pool[randi() % pool.size()]

## Photo texture that remembers its PNG bytes, so saving never reads pixels back
## from the GPU (that read-back returns black on many phones).
func make_photo(img: Image) -> ImageTexture:
	var t := ImageTexture.create_from_image(img)
	t.set_meta("b64", Marshalls.raw_to_base64(img.save_png_to_buffer()))
	return t

## Turkish accusative suffix: Ali'yi, Okan'ı, Ufuk'u, Göktürk'ü
func acc(name: String) -> String:
	var vow := "aeıioöuüAEIİOÖUÜ"
	var last := ""
	for ch in name:
		if vow.contains(ch):
			last = ch.to_lower()
	var v: String = {"a": "ı", "ı": "ı", "o": "u", "u": "u", "e": "i", "i": "i", "ö": "ü", "ü": "ü"}.get(last, "i")
	var ends_vowel := name.length() > 0 and vow.contains(name[name.length() - 1])
	return name + "'" + ("y" if ends_vowel else "") + v

## Turkish genitive suffix: Esra'nın, Murat'ın, Elif'in, Ufuk'un
func gen(name: String) -> String:
	var vow := "aeıioöuüAEIİOÖUÜ"
	var last := ""
	for ch in name:
		if vow.contains(ch):
			last = ch.to_lower()
	var v: String = {"a": "ı", "ı": "ı", "o": "u", "u": "u", "e": "i", "i": "i", "ö": "ü", "ü": "ü"}.get(last, "i")
	var ends_vowel := name.length() > 0 and vow.contains(name[name.length() - 1])
	return name + "'" + ("n" if ends_vowel else "") + v + "n"

## Turkish dative suffix: Ali'ye, Mehmet'e, Can'a
func dat(name: String) -> String:
	if name.ends_with("sı") or name.ends_with("si"):
		return name + "'na"
	var vow := "aeıioöuüAEIİOÖUÜ"
	var back := "aıouAIOU"
	var last := ""
	for ch in name:
		if vow.contains(ch):
			last = ch
	var b := back.contains(last)
	var ends_vowel := name.length() > 0 and vow.contains(name[name.length() - 1])
	return name + "'" + ("y" if ends_vowel else "") + ("a" if b else "e")
