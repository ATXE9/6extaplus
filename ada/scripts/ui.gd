extends CanvasLayer
## All menus: top bar, event feed, person panel, create panel, log, title.

const BG := Color("#27222e")
const BTN := Color("#3a3442")
const YEL := Color("#f6c445")
const SWATCH := ["#ffffff", "#1d1d1d", "#e74c3c", "#3b82f6", "#22c55e", "#facc15", "#a855f7", "#f97316", "#ec4899", "#14b8a6", "#8b5a2b", "#94a3b8"]

var root: Control
var th: Theme
var bold: FontVariation
var day_lbl: Label
var pop_lbl: Label
var speed_btn: Button
var feed: VBoxContainer
var hint_lbl: Label
var panel: PanelContainer
var p_name: Label
var p_status: Label
var p_bars := {}
var p_inv: Label
var p_btns := {}
var create: PanelContainer
var c_name: LineEdit
var c_preview: Control
var c_mode: OptionButton
var c_pers: OptionButton
var c_ship: OptionButton
var c_team: OptionButton
var c_island: OptionButton
var c_gender: OptionButton
var asked_perm := false
var c_status: Label
var c_shirt := Color.WHITE
var c_random_shirt := true
var c_photo: Texture2D = null
var c_target: Agent = null   # editing an existing person
var c_send: Button
var logp: PanelContainer
var res_lbl: Label
var auto_btn: Button
var elect_btn: Button
var log_box: VBoxContainer
var title: PanelContainer
var upd := 0.0
var fdlg: FileDialog

func _ready() -> void:
	layer = 10
	_theme()
	root = Control.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.theme = th
	add_child(root)
	_top()
	_panel()
	_create()
	_log()
	_title()
	G.logged.connect(_on_log)
	G.changed.connect(_refresh_top)

# ------------------------------------------------------------------ theme
func _sb(c: Color, r := 16, m := 12) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = c
	s.set_corner_radius_all(r)
	s.content_margin_left = m
	s.content_margin_right = m
	s.content_margin_top = m * 0.7
	s.content_margin_bottom = m * 0.7
	return s

func _theme() -> void:
	th = Theme.new()
	th.default_font_size = 22
	bold = FontVariation.new()
	bold.base_font = ThemeDB.fallback_font
	bold.variation_embolden = 0.7
	th.default_font = bold
	var p := _sb(Color(BG, 0.96), 24, 20)
	p.border_color = Color("#4a4256")
	p.set_border_width_all(2)
	th.set_stylebox("panel", "PanelContainer", p)
	for st in ["normal", "hover", "focus", "disabled"]:
		th.set_stylebox(st, "Button", _sb(BTN.lightened(0.06) if st == "hover" else BTN, 14, 14))
		th.set_stylebox(st, "OptionButton", _sb(BTN, 14, 14))
	th.set_stylebox("focus", "Button", StyleBoxEmpty.new())
	th.set_stylebox("focus", "OptionButton", StyleBoxEmpty.new())
	th.set_stylebox("pressed", "Button", _sb(BTN.darkened(0.3), 14, 14))
	th.set_stylebox("pressed", "OptionButton", _sb(BTN.darkened(0.3), 14, 14))
	th.set_color("font_color", "Button", Color.WHITE)
	th.set_color("font_hover_color", "Button", Color.WHITE)
	th.set_color("font_pressed_color", "Button", YEL)
	th.set_color("font_focus_color", "Button", Color.WHITE)
	th.set_color("font_color", "Label", Color.WHITE)
	var le := _sb(Color("#1d1923"), 16, 16)
	le.border_color = Color("#e8735a")
	le.set_border_width_all(3)
	th.set_stylebox("normal", "LineEdit", le)
	th.set_stylebox("focus", "LineEdit", le)
	th.set_font_size("font_size", "LineEdit", 26)
	th.set_font_size("font_size", "PopupMenu", 26)
	th.set_constant("v_separation", "PopupMenu", 14)
	th.set_stylebox("panel", "PopupMenu", _sb(BG, 14, 12))
	th.set_constant("separation", "VBoxContainer", 10)
	th.set_constant("separation", "HBoxContainer", 10)
	th.set_constant("h_separation", "HFlowContainer", 8)
	th.set_constant("v_separation", "HFlowContainer", 8)

func _btn(text: String, cb: Callable, col := BTN) -> Button:
	var b := Button.new()
	b.text = text
	b.pressed.connect(cb)
	if col != BTN:
		for st in ["normal", "hover", "pressed"]:
			b.add_theme_stylebox_override(st, _sb(col if st != "pressed" else col.darkened(0.2), 16, 16))
		b.add_theme_color_override("font_color", Color("#2a2200"))
		b.add_theme_color_override("font_hover_color", Color("#2a2200"))
		b.add_theme_color_override("font_pressed_color", Color("#2a2200"))
	return b

func _lbl(text: String, size := 22, col := Color.WHITE) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", col)
	return l

# ------------------------------------------------------------------ top bar + feed
func _top() -> void:
	var bar := PanelContainer.new()
	bar.set_anchors_preset(Control.PRESET_TOP_WIDE)
	bar.offset_left = 12
	bar.offset_right = -12
	bar.offset_top = 14 + _safe_top()
	bar.add_theme_stylebox_override("panel", _sb(Color(BG, 0.9), 22, 12))
	root.add_child(bar)
	var h := HBoxContainer.new()
	bar.add_child(h)
	day_lbl = _lbl("Gün 1 · 07:30", 24)
	day_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	day_lbl.clip_text = true
	day_lbl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	day_lbl.custom_minimum_size.x = 60
	h.add_child(day_lbl)
	pop_lbl = _lbl("0 kişi", 20, Color("#cfc6dc"))
	h.add_child(pop_lbl)
	speed_btn = _btn("1x", _speed)
	h.add_child(speed_btn)
	h.add_child(_btn("Olaylar", open_log))
	h.add_child(_btn("3D Ada", func(): G.main.open_3d()))
	h.add_child(_btn("+ Kişi", open_create, YEL))
	feed = VBoxContainer.new()
	feed.set_anchors_preset(Control.PRESET_TOP_WIDE)
	feed.offset_left = 18
	feed.offset_right = -18
	feed.offset_top = 96 + _safe_top()
	feed.mouse_filter = Control.MOUSE_FILTER_IGNORE
	feed.add_theme_constant_override("separation", 4)
	root.add_child(feed)
	hint_lbl = _lbl("", 24, YEL)
	hint_lbl.set_anchors_preset(Control.PRESET_CENTER_TOP)
	hint_lbl.offset_top = 300
	hint_lbl.grow_horizontal = Control.GROW_DIRECTION_BOTH
	hint_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint_lbl.add_theme_color_override("font_outline_color", Color.BLACK)
	hint_lbl.add_theme_constant_override("outline_size", 8)
	hint_lbl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	root.add_child(hint_lbl)

func _safe_top() -> float:
	var s := DisplayServer.get_display_safe_area()
	var ws := DisplayServer.window_get_size()
	if ws.y <= 0:
		return 0.0
	return clampf(float(s.position.y) * 1280.0 / float(ws.y), 0.0, 80.0) if OS.get_name() == "Android" else 0.0

func _speed() -> void:
	var sp := [1.0, 2.0, 4.0, 8.0, 10.0, 20.0]
	var i := sp.find(G.speed)
	G.speed = sp[(i + 1) % sp.size()]
	speed_btn.text = "%dx" % int(G.speed)

func _refresh_top() -> void:
	pop_lbl.text = "%d kişi" % G.agents.size()

func _on_log(text: String, col: Color) -> void:
	var l := _lbl(text, 19, col)
	l.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.85))
	l.add_theme_constant_override("outline_size", 7)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	feed.add_child(l)
	while feed.get_child_count() > 5:
		var c := feed.get_child(0)
		feed.remove_child(c)
		c.queue_free()
	var tw := create_tween()
	tw.tween_interval(6.0)
	tw.tween_property(l, "modulate:a", 0.0, 1.5)
	tw.tween_callback(l.queue_free)
	if logp.visible:
		_fill_log()

func hint(t: String) -> void:
	hint_lbl.text = t

func _process(delta: float) -> void:
	upd -= delta
	if upd > 0:
		return
	upd = 0.25
	day_lbl.text = "Gün %d · %s · %s · %s%s" % [G.day, G.season_name(), G.clock(), G.weather, " · Gece" if G.is_night() else ""]
	if G.war_t > 0.0:
		day_lbl.text = "SAVAŞ! " + day_lbl.text
	day_lbl.modulate = Color(1, 0.55, 0.5) if G.war_t > 0.0 else Color(1, 1, 1)
	_refresh_top()
	speed_btn.text = "%dx" % int(G.speed)
	if panel.visible:
		_update_agent()

# ------------------------------------------------------------------ person panel
func _panel() -> void:
	panel = PanelContainer.new()
	panel.set_anchors_preset(Control.PRESET_BOTTOM_WIDE)
	panel.offset_left = 10
	panel.offset_right = -10
	panel.offset_bottom = -10
	panel.grow_vertical = Control.GROW_DIRECTION_BEGIN
	panel.visible = false
	root.add_child(panel)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 6)
	panel.add_child(v)
	var h := HBoxContainer.new()
	v.add_child(h)
	p_name = _lbl("", 32)
	p_name.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.add_child(p_name)
	h.add_child(_btn("  X  ", func(): G.main.select(null)))
	p_status = _lbl("", 19, Color("#cfc6dc"))
	p_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	v.add_child(p_status)
	var g := GridContainer.new()
	g.columns = 2
	g.add_theme_constant_override("h_separation", 16)
	g.add_theme_constant_override("v_separation", 6)
	v.add_child(g)
	var bars := [["health", "Sağlık", "#f26a4b"], ["food", "Tokluk", "#f5b82e"], ["water", "Su", "#38c7e8"], ["energy", "Enerji", "#3b8df5"],
		["joy", "Keyif", "#2fbf5a"], ["psych", "Psikoloji", "#a463f2"], ["temp", "Vücut ısısı", "#f59a3b"]]
	for b in bars:
		g.add_child(_lbl(b[1], 20))
		var pb := ProgressBar.new()
		pb.show_percentage = false
		pb.custom_minimum_size = Vector2(0, 22)
		pb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		pb.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		pb.add_theme_stylebox_override("background", _sb(Color("#3d3647"), 11, 0))
		pb.add_theme_stylebox_override("fill", _sb(Color(b[2]), 11, 0))
		g.add_child(pb)
		p_bars[b[0]] = pb
	p_inv = _lbl("", 19, Color("#e8e2f0"))
	v.add_child(p_inv)
	var f := HFlowContainer.new()
	v.add_child(f)
	var cmds := [["house", "Ev yap"], ["city", "Şehre bina yap"], ["request", "Bina iste"], ["shop", "Dükkanında çalış"], ["goto", "Git"], ["eat", "Ye"], ["drink", "Su iç"], ["hunt", "Avlan"], ["sleep", "Uyu"], ["swim", "Yüz"],
		["talk", "Konuş"], ["attack", "Saldır"], ["kill", "Öldür"], ["wood", "Odun topla"], ["fire", "Ateş yak"], ["follow", "Takip et"],
		["design", "Tasarım değiştir"], ["color", "Renk"], ["team", "Takım"], ["chief", "Başkan yap"], ["police", "Polis yap"], ["war", "Savaş başlat"], ["jail", "Tutukla"], ["travel", "Volkan Adası'na git"], ["leave", "Tekne yap, adadan git"], ["kick", "Adadan çıkar"]]
	for c in cmds:
		var b := _btn(c[1], _cmd.bind(c[0]))
		b.add_theme_font_size_override("font_size", 21)
		if c[0] in ["kick", "kill"]:
			b.add_theme_stylebox_override("normal", _sb(Color("#7a2f2f"), 14, 14))
		f.add_child(b)
		p_btns[c[0]] = b

func show_agent(a: Agent) -> void:
	panel.visible = a != null
	if a:
		create.visible = false
		logp.visible = false
		_update_agent()

func _update_agent() -> void:
	var a: Agent = G.main.selected
	if a == null or not is_instance_valid(a):
		panel.visible = false
		return
	p_name.text = a.nick
	p_status.text = a.status_line()
	for k in p_bars:
		p_bars[k].value = a.get(k)
	var hp := "yok"
	if a.house and is_instance_valid(a.house):
		hp = "%%%d" % int(a.house.progress * 100)
	p_inv.text = "Ev %s · Odun %d · Taş %d · Et %d · Buğday %d" % [hp, a.wood, a.stone, a.meat, a.wheat]
	var sh = G.shop_of(a)
	if sh:
		p_inv.text += "\n%s: %d %s · kasada %d odun%s" % [G.CITY_NAMES[sh.note].capitalize(), sh.stock, G.SHOP_ITEM[sh.note], sh.till, (" · depoda %d buğday" % sh.flour) if sh.note == "firin" else ""]
	p_btns.shop.visible = sh != null
	p_btns.request.visible = a.nick == G.mayor and G.mayor != ""
	p_btns.police.text = "Polislikten al" if a.police else "Polis yap"
	p_btns.police.visible = a.police or a.crime == ""
	p_btns.request.disabled = G.req_type != ""
	p_btns.request.text = ("İstek: %s" % G.CITY_NAMES[G.req_type]) if G.req_type != "" else "Bina iste"
	var on_v := G.region_at(a.position) == 1
	p_btns.jail.text = "Yanardağa at" if on_v and a.jailed <= 0 else ("Serbest bırak" if a.jailed > 0 else "Tutukla")
	var vcol := Color("#c0392b") if on_v and a.jailed <= 0 else BTN
	for st in ["normal", "hover"]:
		p_btns.jail.add_theme_stylebox_override(st, _sb(vcol, 14, 14))
	p_btns.travel.text = "Yolculuktan vazgeç" if a.travel_goal else ("%s git" % G.dat(a.dest_name()))
	p_btns.travel.disabled = not a.landed
	p_btns.team.text = "Takım: %s%s" % [Agent.TEAMS[a.team], " (Başkan)" if a.chief else ""]
	p_btns.chief.visible = a.team != 0 and not a.chief
	p_btns.war.visible = a.chief
	p_btns.war.text = "Savaşı bitir" if G.war_t > 0.0 else "Savaş başlat"
	for st in ["normal", "hover"]:
		p_btns.war.add_theme_stylebox_override(st, _sb(Color("#c0392b"), 14, 14))
	p_btns.follow.text = "Takibi bırak" if G.main.follow == a else "Takip et"
	p_btns.leave.text = "Gitmekten vazgeç" if a.leave_goal else "Tekne yap, adadan git"

func _cmd(c: String) -> void:
	var a: Agent = G.main.selected
	if a == null or not is_instance_valid(a):
		return
	match c:
		"attack", "kill":
			G.main.pick_attacker = a
			G.main.pick_kill = c == "kill"
			hint(("%s kimi öldürsün?" if c == "kill" else "%s kime saldırsın?") % a.nick + "\nBir kişiye dokun")
		"goto":
			if a.jailed > 0.0:
				a.say("Hapisteyim, gidemem!")
				return
			G.main.pick_goto = a
			G.main.select(null)
			hint("%s nereye gitsin?\nHaritada bir yere dokun" % a.nick)
			return
		"follow":
			G.main.follow = null if G.main.follow == a else a
		"design":
			open_create(a)
		"color":
			a.shirt = Color(SWATCH[randi() % SWATCH.size()])
		"request":
			G.mayor_request()
		"police":
			if a.police:
				a.police = false
				G.log_event("%s artık polis değil" % a.nick, Color("#90caf9"))
			else:
				G.make_police(a, false)
		"chief":
			for o in G.agents:
				if o.team == a.team: o.chief = false
			a.chief = true
			G.log_event("%s, %s takımın yeni başkanı oldu" % [a.nick, Agent.TEAMS[a.team]], Color("#ffd54a"))
			a.say("Başkanınız benim!", 2.0)
		"war":
			if G.war_t > 0.0:
				G.end_war("%s barış istedi." % a.nick)
			else:
				G.start_war(a)
		"team":
			a.team = (a.team + 1) % Agent.TEAMS.size()
			a.chief = false
			G.fix_chiefs()
			for o in G.agents:
				if o != a and o.team == a.team and a.team != 0:
					a.aff[o.id] = max(a.aff.get(o.id, 0.0), 40.0)
					o.aff[a.id] = max(o.aff.get(a.id, 0.0), 40.0)
		"jail":
			if G.region_at(a.position) == 1 and a.jailed <= 0:
				G.main.select(null)
				a.order("volcano")
				return
			a.order("free" if a.jailed > 0 else "jail")
		"kick":
			G.main.kick(a)
		_:
			a.order(c)
	_update_agent()

# ------------------------------------------------------------------ create / design panel
class Preview extends Control:
	var ui
	func _draw() -> void:
		var fem: bool = ui.c_gender.selected == 2
		var d: Dictionary = {"shirt": ui.c_shirt, "photo": ui.c_photo, "full": ui.c_mode.selected == 1, "g": "f" if fem else "m",
			"pants": Color("#2f3a55"), "skin": Color("#f1c27d"), "hair": Color("#3b2a1e"), "hs": 1 if fem else 0, "facing": 0.0}
		if ui.c_gender.selected == 0 and not ui.c_target:
			d.g = "m"
			d.hs = 2
		if ui.c_target:
			var g0: String = ui.c_target.gender
			d = ui.c_target.look()
			if ui.c_gender.selected > 0 and ("f" if fem else "m") != g0:
				d.g = "f" if fem else "m"
				d.hs = 1 if fem else 0
				d.beard = false
			d.shirt = ui.c_shirt
			d.photo = ui.c_photo
			d.full = ui.c_mode.selected == 1
			d.mode = ""
			d.moving = false
		draw_set_transform(Vector2(size.x / 2, size.y - 8), 0, Vector2(2.1, 2.1))
		Art.person(self, d)

func _create() -> void:
	create = PanelContainer.new()
	create.set_anchors_preset(Control.PRESET_CENTER)
	create.custom_minimum_size = Vector2(660, 0)
	create.grow_horizontal = Control.GROW_DIRECTION_BOTH
	create.grow_vertical = Control.GROW_DIRECTION_BOTH
	create.visible = false
	root.add_child(create)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 12)
	create.add_child(v)
	v.add_child(_lbl("Adaya Yeni Kişi", 30, YEL))
	c_name = LineEdit.new()
	c_name.placeholder_text = "İsim yaz..."
	c_name.max_length = 18
	c_name.custom_minimum_size = Vector2(0, 66)
	v.add_child(c_name)
	var h := HBoxContainer.new()
	v.add_child(h)
	c_preview = Preview.new()
	c_preview.ui = self
	c_preview.custom_minimum_size = Vector2(150, 170)
	h.add_child(c_preview)
	var pv := VBoxContainer.new()
	pv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.add_child(pv)
	pv.add_child(_btn("Tasarım yükle (resim)", _pick_photo))
	c_mode = OptionButton.new()
	c_mode.add_item("Resim sadece yüz olsun")
	c_mode.add_item("Resim tüm vücut olsun")
	c_mode.item_selected.connect(func(_i): c_preview.queue_redraw())
	pv.add_child(c_mode)
	pv.add_child(_btn("Resmi kaldır", func(): c_photo = null; c_preview.queue_redraw(); c_status.text = "Resim kaldırıldı."))
	v.add_child(_lbl("Kıyafet rengi", 20, Color("#cfc6dc")))
	var sw := HFlowContainer.new()
	v.add_child(sw)
	for hx in SWATCH:
		var b := Button.new()
		b.custom_minimum_size = Vector2(44, 44)
		var s := _sb(Color(hx), 22, 0)
		s.border_color = Color("#ffffff40")
		s.set_border_width_all(2)
		for st in ["normal", "hover", "pressed"]:
			b.add_theme_stylebox_override(st, s)
		b.pressed.connect(func(): c_shirt = Color(hx); c_random_shirt = false; c_preview.queue_redraw())
		sw.add_child(b)
	sw.add_child(_btn("Rastgele", func(): c_random_shirt = true; c_shirt = Color.from_hsv(randf(), 0.6, 0.85); c_preview.queue_redraw()))
	var h2 := HBoxContainer.new()
	v.add_child(h2)
	c_gender = OptionButton.new()
	c_gender.add_item("Cinsiyet: Rastgele")
	c_gender.add_item("Cinsiyet: Erkek")
	c_gender.add_item("Cinsiyet: Kız")
	c_gender.item_selected.connect(func(_i): c_preview.queue_redraw())
	v.add_child(c_gender)
	c_pers = OptionButton.new()
	c_pers.add_item("Kişilik: Rastgele")
	for p in Agent.PERS:
		c_pers.add_item("Kişilik: " + p)
	c_pers.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h2.add_child(c_pers)
	c_ship = OptionButton.new()
	c_ship.add_item("Gemi: Rastgele")
	for p in Agent.SHIPS:
		c_ship.add_item("Gemi: " + p)
	c_ship.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h2.add_child(c_ship)
	c_team = OptionButton.new()
	for t in Agent.TEAMS:
		c_team.add_item("Takım: " + t)
	var h3 := HBoxContainer.new()
	v.add_child(h3)
	c_team.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h3.add_child(c_team)
	c_island = OptionButton.new()
	c_island.add_item("Ada: Ana Ada")
	c_island.add_item("Ada: Volkan Adası")
	c_island.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h3.add_child(c_island)
	c_send = _btn("Adaya gönder", _send, YEL)
	c_send.custom_minimum_size = Vector2(0, 74)
	c_send.add_theme_font_size_override("font_size", 28)
	v.add_child(c_send)
	c_status = _lbl("Tasarım hazır. İsim yazıp adaya gönder.", 19, Color("#cfc6dc"))
	c_status.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	v.add_child(c_status)
	v.add_child(_btn("Kapat", func(): create.visible = false))

func open_create(target: Agent = null) -> void:
	c_target = target
	create.visible = true
	panel.visible = false if target == null else panel.visible
	logp.visible = false
	if target:
		c_name.text = target.nick
		c_shirt = target.shirt
		c_photo = target.photo
		c_mode.selected = 1 if target.photo_full else 0
		c_pers.selected = Agent.PERS.find(target.pers) + 1
		c_team.selected = target.team
		c_island.visible = false
		c_gender.selected = 2 if target.gender == "f" else 1
		c_send.text = "Tasarımı kaydet"
		c_status.text = "%s için yeni tasarımı seç." % target.nick
		panel.visible = false
	else:
		c_name.text = ""
		c_island.visible = true
		c_photo = null
		c_random_shirt = true
		c_shirt = Color.from_hsv(randf(), 0.6, 0.85)
		c_send.text = "Adaya gönder"
		c_status.text = "Tasarım hazır. İsim yazıp adaya gönder."
	c_preview.queue_redraw()
	root.move_child(create, root.get_child_count() - 1)

func _send() -> void:
	var nm := c_name.text.strip_edges()
	if c_target and is_instance_valid(c_target):
		var a := c_target
		if nm != "":
			a.nick = nm
		a.shirt = c_shirt
		a.photo = c_photo
		a.photo_full = c_mode.selected == 1
		if c_pers.selected > 0:
			a.pers = Agent.PERS[c_pers.selected - 1]
		a.team = c_team.selected
		var ng := "f" if c_gender.selected == 2 else "m"
		if c_gender.selected > 0 and ng != a.gender:
			a.set_gender(ng)
		create.visible = false
		G.main.select(a)
		return
	if nm == "":
		c_status.text = "Önce bir isim yaz."
		return
	var d := {"name": nm, "photo": c_photo, "full": c_mode.selected == 1, "team": c_team.selected, "island": c_island.selected}
	if c_gender.selected > 0:
		d.g = "f" if c_gender.selected == 2 else "m"
	d.shirt = c_shirt if not c_random_shirt else Color.from_hsv(randf(), 0.6, 0.85)
	if c_pers.selected > 0:
		d.pers = Agent.PERS[c_pers.selected - 1]
	if c_ship.selected > 0:
		d.ship = c_ship.selected - 1
	G.main.spawn_agent(d)
	c_status.text = "%s gemiyle %s doğru yola çıktı!" % [nm, G.dat(["Ana Ada", "Volkan Adası"][c_island.selected])]
	c_name.text = ""
	c_photo = null
	c_preview.queue_redraw()
	create.visible = false

func _pick_photo() -> void:
	if OS.get_name() == "Android":
		var granted := OS.get_granted_permissions()
		var has_read := granted.has("android.permission.READ_MEDIA_IMAGES") or granted.has("android.permission.READ_EXTERNAL_STORAGE")
		if not has_read and not asked_perm:
			asked_perm = true
			c_status.text = "Resimlere erişim izni ver, sonra tekrar \"Tasarım yükle\"ye bas."
			OS.request_permissions()
			return
	var filters := PackedStringArray(["*.png, *.jpg, *.jpeg, *.webp;Resimler;image/png,image/jpeg,image/webp"])
	if DisplayServer.has_feature(DisplayServer.FEATURE_NATIVE_DIALOG_FILE):
		DisplayServer.file_dialog_show("Resim seç", "", "", false, DisplayServer.FILE_DIALOG_MODE_OPEN_FILE,
			filters, func(ok: bool, paths: PackedStringArray, _i: int): _on_file.call_deferred(ok, paths))
	else:
		if fdlg == null:
			fdlg = FileDialog.new()
			fdlg.file_mode = FileDialog.FILE_MODE_OPEN_FILE
			fdlg.access = FileDialog.ACCESS_FILESYSTEM
			fdlg.filters = PackedStringArray(["*.png, *.jpg, *.jpeg, *.webp ; Resimler"])
			fdlg.file_selected.connect(func(p): _on_file(true, PackedStringArray([p])))
			add_child(fdlg)
		fdlg.popup_centered_ratio(0.9)

func _on_file(ok: bool, paths: PackedStringArray) -> void:
	if not ok or paths.is_empty():
		return
	var path := paths[0]
	var img := Image.load_from_file(path)
	if img == null or img.is_empty():
		var bytes := FileAccess.get_file_as_bytes(path)
		img = Image.new()
		if bytes.size() == 0 or (img.load_jpg_from_buffer(bytes) != OK and img.load_png_from_buffer(bytes) != OK and img.load_webp_from_buffer(bytes) != OK):
			c_status.text = "Resim açılamadı. Ayarlardan oyuna Fotoğraflar iznini ver ya da başka bir resim dene."
			return
	img.convert(Image.FORMAT_RGBA8)
	if c_mode.selected == 0:
		var s: int = min(img.get_width(), img.get_height())
		var y := int((img.get_height() - s) * 0.25)
		img = img.get_region(Rect2i((img.get_width() - s) / 2, y, s, s))
		img.resize(128, 128, Image.INTERPOLATE_BILINEAR)
	else:
		var sc := 220.0 / float(maxi(img.get_width(), img.get_height()))
		img.resize(max(1, int(img.get_width() * sc)), max(1, int(img.get_height() * sc)), Image.INTERPOLATE_BILINEAR)
	c_photo = G.make_photo(img)
	c_status.text = "Tasarım hazır. İsim yazıp adaya gönder."
	c_preview.queue_redraw()

# ------------------------------------------------------------------ event log + title
func _log() -> void:
	logp = PanelContainer.new()
	logp.set_anchors_preset(Control.PRESET_FULL_RECT)
	logp.offset_left = 20
	logp.offset_right = -20
	logp.offset_top = 110
	logp.offset_bottom = -30
	logp.visible = false
	root.add_child(logp)
	var v := VBoxContainer.new()
	logp.add_child(v)
	var h := HBoxContainer.new()
	v.add_child(h)
	var t := _lbl("Olaylar", 30, YEL)
	t.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.add_child(t)
	h.add_child(_btn("  X  ", func(): logp.visible = false))
	var h2 := HBoxContainer.new()
	v.add_child(h2)
	res_lbl = _lbl("", 19, Color("#e8e2f0"))
	res_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	res_lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	h2.add_child(res_lbl)
	var rb := _btn("Malzemeleri yenile", func():
		G.renew_resources()
		_fill_log(), YEL)
	rb.add_theme_font_size_override("font_size", 21)
	h2.add_child(rb)
	auto_btn = _btn("", func():
		G.auto_arrive = not G.auto_arrive
		G.log_event("Adaya kendiliğinden yeni kişi gelmesi " + ("açıldı" if G.auto_arrive else "kapatıldı"), Color("#9be7ff"))
		_fill_log())
	auto_btn.add_theme_font_size_override("font_size", 21)
	var h3 := HBoxContainer.new()
	v.add_child(h3)
	auto_btn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h3.add_child(auto_btn)
	elect_btn = _btn("Seçim başlat", func():
		if G.mayor_agent() == null:
			G.log_event("Seçim için önce bir belediye başkanı olmalı", Color("#ff8a80"))
		else:
			G.start_campaign()
		_fill_log(), Color("#ce93d8"))
	elect_btn.add_theme_font_size_override("font_size", 21)
	h3.add_child(elect_btn)
	var sc := ScrollContainer.new()
	sc.size_flags_vertical = Control.SIZE_EXPAND_FILL
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	v.add_child(sc)
	log_box = VBoxContainer.new()
	log_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	sc.add_child(log_box)

func open_log() -> void:
	logp.visible = true
	create.visible = false
	_fill_log()
	root.move_child(logp, root.get_child_count() - 1)

func _fill_log() -> void:
	for c in log_box.get_children():
		c.queue_free()
	auto_btn.text = "Yeni gelenler: " + ("AÇIK" if G.auto_arrive else "KAPALI")
	auto_btn.modulate = Color(1, 1, 1) if G.auto_arrive else Color(1, 0.6, 0.6)
	var c := G.resource_counts()
	var pct := func(k): return int(100.0 * c[k][0] / maxf(1.0, c[k][1]))
	elect_btn.disabled = G.campaign_t > 0.0
	elect_btn.text = "Seçim sürüyor" if G.campaign_t > 0.0 else "Seçim başlat"
	var may := ""
	if G.mayor != "":
		may = "\nBelediye başkanı: %s%s" % [G.mayor, (" · İstek: " + G.CITY_NAMES[G.req_type]) if G.req_type != "" else ""]
	may = "\nMevsim: %s (%d gün kaldı)" % [G.season_name(), G.season_days_left()] + may
	res_lbl.text = "Kalan malzeme:\nAğaç %%%d · Taş %%%d · Yiyecek %%%d" % [pct.call("wood"), pct.call("stone"), pct.call("food")] + may
	for i in range(G.history.size() - 1, -1, -1):
		var e: Array = G.history[i]
		var l := _lbl("Gün %d %s  %s" % [e[2], e[3], e[0]], 20, e[1])
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		log_box.add_child(l)

func _title() -> void:
	if G.main.args.has("shot"):
		return
	title = PanelContainer.new()
	title.set_anchors_preset(Control.PRESET_CENTER)
	title.custom_minimum_size = Vector2(600, 0)
	title.grow_horizontal = Control.GROW_DIRECTION_BOTH
	title.grow_vertical = Control.GROW_DIRECTION_BOTH
	root.add_child(title)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 16)
	title.add_child(v)
	var t := _lbl("ADA HAYATI", 56, YEL)
	t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.add_child(t)
	var s := _lbl("Adaya insanlar gönder, ne yapacaklarını izle!\n\n- \"+ Kişi\" ile isim ve resim vererek yeni biri gönder\n- Bir kişiye dokunup durumunu gör ve emir ver\n- Parmağınla kaydır, iki parmakla yakınlaştır", 21, Color("#e8e2f0"))
	s.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	v.add_child(s)
	var saved: bool = G.main.has_save() and not G.main.args.has("new")
	var b := _btn("Devam et" if saved else "Başla", _close_title, YEL)
	b.custom_minimum_size = Vector2(0, 76)
	b.add_theme_font_size_override("font_size", 30)
	v.add_child(b)
	if saved:
		var nb := _btn("Yeni ada (kayıt silinir)", func(): G.main.new_island(); _close_title())
		nb.custom_minimum_size = Vector2(0, 64)
		v.add_child(nb)
		var info := _lbl("Oyun otomatik kaydediliyor.", 18, Color("#cfc6dc"))
		info.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		v.add_child(info)

func _close_title() -> void:
	if title:
		title.queue_free()
		title = null

## Android back button: close the top-most window. Returns false if nothing was open.
func back() -> bool:
	if G.main.v3d:
		if G.main.v3d.follow != null:
			G.main.v3d._unfollow()
		else:
			G.main.close_3d()
		return true
	if G.main.pick_attacker or G.main.pick_goto:
		G.main.pick_attacker = null
		G.main.pick_goto = null
		hint("")
		return true
	if title:
		title.queue_free()
		title = null
		return true
	for p in [create, logp, panel]:
		if p.visible:
			p.visible = false
			if p == panel:
				G.main.select(null)
			return true
	return false
