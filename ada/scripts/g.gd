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
}

func _ready() -> void:
	load_data()

func load_data() -> void:
	var f := FileAccess.open("res://data/terrain.bin", FileAccess.READ)
	terrain = f.get_buffer(f.get_length())
	info = JSON.parse_string(FileAccess.get_file_as_string("res://data/island.json"))
	WORLD = info.world
	CELL = info.cell
	N = int(info.n)
	AN = int(WORLD / AC)
	astar.region = Rect2i(0, 0, AN, AN)
	astar.cell_size = Vector2(AC, AC)
	astar.offset = Vector2(AC / 2, AC / 2)
	astar.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	astar.default_compute_heuristic = AStarGrid2D.HEURISTIC_EUCLIDEAN
	astar.update()
	for j in AN:
		for i in AN:
			var t := tile(Vector2((i + 0.5) * AC, (j + 0.5) * AC))
			if t == 0 or t == 8:
				astar.set_point_solid(Vector2i(i, j), true)
			elif t == 4:
				astar.set_point_weight_scale(Vector2i(i, j), 5.0)

func tile(p: Vector2) -> int:
	var i := int(p.x / CELL)
	var j := int(p.y / CELL)
	if i < 0 or j < 0 or i >= N or j >= N:
		return 0
	return terrain[j * N + i]

func walkable(p: Vector2) -> bool:
	var t := tile(p)
	return t != 0 and t != 8

func is_water(p: Vector2) -> bool:
	return tile(p) == 4

func _free_cell(c: Vector2i) -> Vector2i:
	c = c.clamp(Vector2i.ZERO, Vector2i(AN - 1, AN - 1))
	if not astar.is_point_solid(c):
		return c
	for r in range(1, 6):
		for dy in range(-r, r + 1):
			for dx in range(-r, r + 1):
				var q := c + Vector2i(dx, dy)
				if q.x >= 0 and q.y >= 0 and q.x < AN and q.y < AN and not astar.is_point_solid(q):
					return q
	return c

func find_path(from: Vector2, to: Vector2) -> PackedVector2Array:
	if from.distance_to(to) < AC * 1.5:
		return PackedVector2Array([to])
	var a := _free_cell(Vector2i(from / AC))
	var b := _free_cell(Vector2i(to / AC))
	var p := astar.get_point_path(a, b)
	if p.is_empty():
		return PackedVector2Array([to])
	if p.size() > 1:
		p.remove_at(0)
	p[p.size() - 1] = to if walkable(to) or is_water(to) else p[p.size() - 1]
	return p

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
		q = q.clamp(Vector2(50, 50), Vector2(WORLD - 50, WORLD - 50))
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
	for o in list:
		if not is_instance_valid(o):
			continue
		var d: float = o.position.distance_to(p)
		if d < bd and ok.call(o):
			bd = d
			best = o
	return best

func unused_name(g: String) -> String:
	var names: Array = NAMES_F if g == "f" else NAMES_M
	var used := {}
	for a in agents:
		used[a.nick] = true
	var pool := []
	for n in names:
		if not used.has(n):
			pool.append(n)
	if pool.is_empty():
		return names[randi() % names.size()] + " " + str(randi() % 90 + 10)
	return pool[randi() % pool.size()]

## Turkish dative suffix: Ali'ye, Mehmet'e, Can'a
func dat(name: String) -> String:
	var vow := "aeıioöuüAEIİOÖUÜ"
	var back := "aıouAIOU"
	var last := ""
	for ch in name:
		if vow.contains(ch):
			last = ch
	var b := back.contains(last)
	var ends_vowel := name.length() > 0 and vow.contains(name[name.length() - 1])
	return name + "'" + ("y" if ends_vowel else "") + ("a" if b else "e")
