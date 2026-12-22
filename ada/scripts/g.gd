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
var auto_arrive := true   # newcomers wash up on their own each day
var erupt_next := 400.0
var off: Array = []      # Volkan Adası parts turned off after a crash while drawing them
var drawn := {}          # first-draw breadcrumbs already written this run
var prev_boot := ""     # where the previous start stopped ("ok" = fine)

const WEATHER := {"Güneşli": 0.38, "Bulutlu": 0.24, "Yağmurlu": 0.18, "Fırtına": 0.07, "Karlı": 0.13}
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
		if is_instance_valid(r):
			r.renew()
	log_event("Ada yenilendi: ağaçlar, çalılar ve taşlar geri geldi!", Color("#b9fbc0"))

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
		if not is_instance_valid(r):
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
	return {"Yağmurlu": -12.0, "Fırtına": -18.0, "Karlı": -30.0, "Bulutlu": -4.0}.get(weather, 0.0)

func rainy() -> bool:
	return weather == "Yağmurlu" or weather == "Fırtına"

func next_weather() -> void:
	var r := randf()
	var acc := 0.0
	var w := "Güneşli"
	for k in WEATHER:
		acc += WEATHER[k]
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
