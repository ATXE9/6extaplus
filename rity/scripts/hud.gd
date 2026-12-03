extends CanvasLayer
## Dokunmatik kontroller (çoklu dokunma), bilgi göstergesi, harita, ayarlar ve başlık ekranı.

signal teleport_requested(x: float, z: float)
signal quality_changed

var player: Node3D

var joy_idx := -1
var joy_center := Vector2.ZERO
var look_idx := -1
var joy_vec := Vector2.ZERO
const JOY_R := 110.0

var root: Control
var info: Label
var compass: Label
var fps_label: Label
var buttons := {}  # ad -> Control
var map_panel: Control
var map_rect: TextureRect
var map_marker: Control
var map_target := Vector2.INF
var map_target_marker: Control
var settings_panel: Control
var title_panel: Control
var joy_draw: Control

# [görünen ad, veri içindeki ad, boylam, enlem (yedek)]
const QUICK := [
	["Rize Merkez", "Rize", 40.5177, 41.0255], ["Ayder Yaylası", "Ayder", 41.1036, 40.9547],
	["Çamlıhemşin", "Çamlıhemşin", 41.0050, 41.0472], ["Zil Kale", "Zilkale", 41.0385, 40.9838],
	["Pazar", "Pazar", 40.8847, 41.1789], ["Ardeşen", "Ardeşen", 41.0019, 41.1914],
	["Fındıklı", "Fındıklı", 41.1408, 41.2731], ["Çayeli", "Çayeli", 40.7300, 41.0886],
	["Hemşin", "Hemşin", 40.8992, 41.0497], ["İkizdere", "İkizdere", 40.5564, 40.7778],
	["Anzer Yaylası", "Anzer", 40.5258, 40.6064], ["Kalkandere", "Kalkandere", 40.4419, 40.9294],
	["Güneysu", "Güneysu", 40.6031, 40.9844], ["İyidere", "İyidere", 40.3708, 41.0094],
	["Derepazarı", "Derepazarı", 40.4214, 41.0233], ["Palovit Şelalesi", "Palovit Şelalesi", 41.06, 40.98],
	["Kaçkar Dağı (3931 m)", "Kaçkar Dağı", 41.1597, 40.8344],
]

func _ready() -> void:
	layer = 5
	root = Control.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(root)
	joy_draw = JoyDraw.new()
	joy_draw.hud = self
	joy_draw.set_anchors_preset(Control.PRESET_FULL_RECT)
	joy_draw.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(joy_draw)

	info = _label("", 26, Vector2(24, 18))
	compass = _label("", 30, Vector2(0, 14))
	compass.set_anchors_preset(Control.PRESET_CENTER_TOP)
	compass.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	compass.offset_left = -200
	compass.offset_right = 200
	fps_label = _label("", 18, Vector2(24, 0))
	fps_label.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	fps_label.offset_top = -34
	_hud_button("kos", "KOŞ", Vector2(-150, -330), 110)
	_hud_button("zipla", "ZIPLA", Vector2(-290, -190), 110)
	_hud_button("harita", "HARİTA", Vector2(-170, 20), 0, true)
	_hud_button("ayar", "⚙", Vector2(-260, 20), 0, true)
	_build_map()
	_build_settings()
	_build_title()

func _label(t: String, size: int, pos: Vector2) -> Label:
	var l := Label.new()
	l.text = t
	l.position = pos
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.8))
	l.add_theme_constant_override("outline_size", 8)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(l)
	return l

func _style(bg: Color, radius: int) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = bg
	sb.set_corner_radius_all(radius)
	sb.border_color = Color(1, 1, 1, 0.35)
	sb.set_border_width_all(2)
	return sb

func _hud_button(id: String, text: String, off: Vector2, size: int, top := false) -> void:
	var p := Panel.new()
	var s := Vector2(size, size) if size > 0 else Vector2(80 if text == "⚙" else 130, 64)
	p.add_theme_stylebox_override("panel", _style(Color(0, 0, 0, 0.35), int(s.y / 2) if size > 0 else 14))
	p.set_anchors_preset(Control.PRESET_TOP_RIGHT if top else Control.PRESET_BOTTOM_RIGHT)
	p.offset_left = off.x
	p.offset_top = off.y
	p.offset_right = off.x + s.x
	p.offset_bottom = off.y + s.y
	p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var l := Label.new()
	l.text = text
	l.set_anchors_preset(Control.PRESET_FULL_RECT)
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.add_theme_font_size_override("font_size", 26)
	p.add_child(l)
	root.add_child(p)
	buttons[id] = p

func _panel_open() -> bool:
	return map_panel.visible or settings_panel.visible or title_panel.visible

# ------------------------------------------------------------------ dokunma

func _hit_button(pos: Vector2) -> String:
	for id in buttons:
		var c: Control = buttons[id]
		if c.visible and c.get_global_rect().grow(12).has_point(pos):
			return id
	return ""

func _press(id: String) -> void:
	match id:
		"kos":
			player.running = not player.running
		"zipla":
			player.jump()
		"harita":
			open_map()
		"ayar":
			open_settings()

func _input(e: InputEvent) -> void:
	if _panel_open():
		joy_idx = -1
		look_idx = -1
		_update_joy(Vector2.ZERO)
		return
	if e is InputEventScreenTouch:
		if e.pressed:
			var id := _hit_button(e.position)
			if id != "":
				_press(id)
			elif e.position.x < root.size.x * 0.42 and joy_idx < 0:
				joy_idx = e.index
				joy_center = e.position
				_update_joy(Vector2.ZERO)
			elif look_idx < 0:
				look_idx = e.index
		else:
			if e.index == joy_idx:
				joy_idx = -1
				_update_joy(Vector2.ZERO)
			if e.index == look_idx:
				look_idx = -1
	elif e is InputEventScreenDrag:
		if e.index == joy_idx:
			_update_joy((e.position - joy_center) / JOY_R)
		elif e.index == look_idx:
			player.look(e.relative)

func _update_joy(v: Vector2) -> void:
	if v.length() > 1.0:
		v = v.normalized()
	joy_vec = v
	player.move_input = Vector2(v.x, -v.y)
	joy_draw.queue_redraw()

# ------------------------------------------------------------------ bilgi

func _process(_d: float) -> void:
	if player == null:
		return
	root.visible = not title_panel.visible
	var p := player.position
	var near := World.nearest_place(p.x, p.z)
	var where := "Rize"
	if not near.is_empty():
		where = near.n if near.d < 600.0 else "%s yakını (%.1f km)" % [near.n, near.d / 1000.0]
	var mode := "Yüzüyor" if player.swimming else ("Koşuyor" if player.running else "Yürüyor")
	info.text = "%s\nRakım: %d m  ·  %s" % [where, int(round(maxf(p.y, 0.0))), mode]
	var hd: float = player.heading_deg()
	var names := ["K", "KD", "D", "GD", "G", "GB", "B", "KB"]
	compass.text = "%s  %d°" % [names[int(round(hd / 45.0)) % 8], int(hd)]
	fps_label.text = "%d FPS" % Engine.get_frames_per_second()
	(buttons.kos.get_child(0) as Label).modulate = Color(1, 0.85, 0.3) if player.running else Color.WHITE
	if map_panel.visible:
		_place_marker(map_marker, Vector2(p.x, p.z))

# ------------------------------------------------------------------ harita

func _full_panel(bg: Color) -> Panel:
	var p := Panel.new()
	p.set_anchors_preset(Control.PRESET_FULL_RECT)
	p.add_theme_stylebox_override("panel", _style(bg, 0))
	p.visible = false
	add_child(p)
	return p

func _button(text: String, cb: Callable, size := 24) -> Button:
	var b := Button.new()
	b.text = text
	b.add_theme_font_size_override("font_size", size)
	b.custom_minimum_size = Vector2(0, 56)
	b.pressed.connect(cb)
	return b

func _build_map() -> void:
	map_panel = _full_panel(Color(0.03, 0.06, 0.07, 0.96))
	var hb := HBoxContainer.new()
	hb.set_anchors_preset(Control.PRESET_FULL_RECT)
	hb.offset_left = 16
	hb.offset_top = 16
	hb.offset_right = -16
	hb.offset_bottom = -16
	map_panel.add_child(hb)
	map_rect = TextureRect.new()
	map_rect.texture = World.map_tex
	map_rect.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	map_rect.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	map_rect.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	map_rect.size_flags_stretch_ratio = 3.0
	map_rect.gui_input.connect(_map_input)
	hb.add_child(map_rect)
	map_marker = MapMarker.new()
	map_marker.color = Color(1, 0.25, 0.2)
	map_rect.add_child(map_marker)
	map_target_marker = MapMarker.new()
	map_target_marker.color = Color(1, 0.9, 0.2)
	map_target_marker.visible = false
	map_rect.add_child(map_target_marker)
	var side := VBoxContainer.new()
	side.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	side.add_theme_constant_override("separation", 8)
	hb.add_child(side)
	var t := Label.new()
	t.text = "Haritaya dokun, sonra ışınlan"
	t.autowrap_mode = TextServer.AUTOWRAP_WORD
	t.add_theme_font_size_override("font_size", 20)
	side.add_child(t)
	side.add_child(_button("Buraya ışınlan", func():
		if map_target != Vector2.INF:
			teleport_requested.emit(map_target.x, map_target.y)
			map_panel.visible = false))
	side.add_child(_button("Kapat", func(): map_panel.visible = false))
	var sc := ScrollContainer.new()
	sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	side.add_child(sc)
	var list := VBoxContainer.new()
	list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sc.add_child(list)
	for q in QUICK:
		var w := _quick_pos(q)
		list.add_child(_button(q[0], func():
			teleport_requested.emit(w.x, w.y)
			map_panel.visible = false, 20))

## Hızlı gidilecek yer: OSM'de aynı isim varsa onun konumu, yoksa kayıtlı koordinat
func _quick_pos(q: Array) -> Vector2:
	var fallback := World.lonlat_to_world(q[2], q[3])
	var best := Vector2.INF
	for p in World.places:
		if p.n == q[1]:
			var w := Vector2(p.x, p.z)
			# aynı isimli birden fazla yer varsa yedek koordinata en yakını
			if best == Vector2.INF or w.distance_to(fallback) < best.distance_to(fallback):
				best = w
	return best if best != Vector2.INF and best.distance_to(fallback) < 8000.0 else fallback

func _map_frame() -> Rect2:
	# TextureRect içinde görüntünün çizildiği alan (oran korunarak ortalanmış)
	var ts := Vector2(World.w, World.h)
	var s := map_rect.size
	var k := minf(s.x / ts.x, s.y / ts.y)
	var d := ts * k
	return Rect2((s - d) * 0.5, d)

func _place_marker(m: Control, wp: Vector2) -> void:
	var fr := _map_frame()
	m.position = fr.position + World.world_to_uv(wp.x, wp.y) * fr.size
	m.rotation = deg_to_rad(player.heading_deg()) if m == map_marker else 0.0

func _map_input(e: InputEvent) -> void:
	if (e is InputEventMouseButton and e.pressed) or (e is InputEventScreenTouch and e.pressed):
		var fr := _map_frame()
		var uv: Vector2 = (e.position - fr.position) / fr.size
		if uv.x >= 0 and uv.y >= 0 and uv.x <= 1 and uv.y <= 1:
			map_target = World.uv_to_world(uv)
			map_target_marker.visible = true
			_place_marker(map_target_marker, map_target)

## Ayarlar her zaman en önde açılsın (başlık ekranının arkasında kalmasın)
var _title_was_open := false

func open_settings() -> void:
	_title_was_open = title_panel.visible
	title_panel.visible = false
	settings_panel.visible = true
	move_child(settings_panel, get_child_count() - 1)

func open_map() -> void:
	map_panel.visible = true
	move_child(map_panel, get_child_count() - 1)
	if map_target != Vector2.INF:
		_place_marker.call_deferred(map_target_marker, map_target)

# ------------------------------------------------------------------ ayarlar

func _build_settings() -> void:
	settings_panel = _full_panel(Color(0.03, 0.06, 0.07, 0.97))
	var vb := VBoxContainer.new()
	vb.set_anchors_preset(Control.PRESET_CENTER)
	vb.custom_minimum_size = Vector2(520, 0)
	vb.offset_left = -260
	vb.offset_right = 260
	vb.offset_top = -230
	vb.add_theme_constant_override("separation", 14)
	settings_panel.add_child(vb)
	var t := Label.new()
	t.text = "Ayarlar"
	t.add_theme_font_size_override("font_size", 36)
	t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(t)
	var gl := Label.new()
	gl.text = "Grafik kalitesi"
	gl.add_theme_font_size_override("font_size", 22)
	vb.add_child(gl)
	var hb := HBoxContainer.new()
	vb.add_child(hb)
	var group := ButtonGroup.new()
	var names := ["Düşük", "Orta", "Yüksek"]
	for i in 3:
		var b := _button(names[i], func():
			Settings.set_quality(i)
			quality_changed.emit())
		b.toggle_mode = true
		b.button_group = group
		b.button_pressed = Settings.quality == i
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		hb.add_child(b)
	var sl := Label.new()
	sl.text = "Bakış hassasiyeti"
	sl.add_theme_font_size_override("font_size", 22)
	vb.add_child(sl)
	var slider := HSlider.new()
	slider.min_value = 0.3
	slider.max_value = 2.5
	slider.step = 0.05
	slider.value = Settings.look_sensitivity
	slider.custom_minimum_size = Vector2(0, 48)
	slider.value_changed.connect(func(v):
		Settings.look_sensitivity = v
		Settings.save())
	vb.add_child(slider)
	vb.add_child(_button("Devam", func():
		settings_panel.visible = false
		if _title_was_open:
			title_panel.visible = true, 28))

# ------------------------------------------------------------------ başlık

func _build_title() -> void:
	title_panel = _full_panel(Color(0, 0, 0, 0.0))
	title_panel.visible = true
	var shade := ColorRect.new()
	shade.color = Color(0.0, 0.05, 0.04, 0.35)
	shade.set_anchors_preset(Control.PRESET_FULL_RECT)
	shade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	title_panel.add_child(shade)
	var vb := VBoxContainer.new()
	vb.set_anchors_preset(Control.PRESET_CENTER)
	vb.offset_left = -280
	vb.offset_right = 280
	vb.offset_top = -220
	vb.add_theme_constant_override("separation", 12)
	title_panel.add_child(vb)
	var t := Label.new()
	t.text = "RİTY"
	t.add_theme_font_size_override("font_size", 120)
	t.add_theme_color_override("font_outline_color", Color(0.02, 0.15, 0.1))
	t.add_theme_constant_override("outline_size", 18)
	t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(t)
	var st := Label.new()
	st.text = "Rize'yi yürüyerek keşfet"
	st.add_theme_font_size_override("font_size", 30)
	st.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.7))
	st.add_theme_constant_override("outline_size", 8)
	st.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	vb.add_child(st)
	var sp := Control.new()
	sp.custom_minimum_size = Vector2(0, 30)
	vb.add_child(sp)
	if Settings.last_position != Vector3.INF:
		vb.add_child(_button("Kaldığın yerden devam et", func(): _start(true), 30))
	vb.add_child(_button("Rize Merkez'den başla", func(): _start(false), 30))
	vb.add_child(_button("Ayarlar", open_settings, 26))

signal start_requested(resume: bool)

func _start(resume: bool) -> void:
	title_panel.visible = false
	start_requested.emit(resume)

# ------------------------------------------------------------------ çizim yardımcıları

class JoyDraw extends Control:
	var hud
	func _draw() -> void:
		if hud.joy_idx < 0:
			var c := Vector2(170, size.y - 170)
			draw_circle(c, hud.JOY_R, Color(1, 1, 1, 0.08))
			draw_arc(c, hud.JOY_R, 0, TAU, 48, Color(1, 1, 1, 0.25), 3)
			draw_circle(c, 44, Color(1, 1, 1, 0.22))
			return
		draw_circle(hud.joy_center, hud.JOY_R, Color(1, 1, 1, 0.1))
		draw_arc(hud.joy_center, hud.JOY_R, 0, TAU, 48, Color(1, 1, 1, 0.35), 3)
		draw_circle(hud.joy_center + hud.joy_vec * hud.JOY_R, 46, Color(1, 1, 1, 0.45))

class MapMarker extends Control:
	var color := Color.RED
	func _draw() -> void:
		draw_colored_polygon(PackedVector2Array([Vector2(0, -16), Vector2(10, 10), Vector2(0, 4), Vector2(-10, 10)]), color)
		draw_polyline(PackedVector2Array([Vector2(0, -16), Vector2(10, 10), Vector2(0, 4), Vector2(-10, 10), Vector2(0, -16)]), Color.BLACK, 2)
