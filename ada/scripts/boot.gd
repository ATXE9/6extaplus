extends Control
## Light first scene: shows "Yükleniyor..." at once, loads the island in the
## background, and if the previous start never finished, shows the tail of
## the previous log so the problem can be reported.

const BOOT := "user://acilis.txt"
var lbl: Label
var info: Label
var t := 0.0
var started := false
var stage := 0
var report := false
var choice := ""          # "", "devam", "yeni"
var ready_scene: PackedScene = null
var btns: VBoxContainer
const SAVE := "user://ada_kayit.json"

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	var bg := ColorRect.new()
	bg.color = Color(0.247, 0.62, 0.9)
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)
	lbl = Label.new()
	lbl.text = "Ada Hayatı\nYükleniyor..."
	lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl.set_anchors_preset(Control.PRESET_CENTER_TOP)
	lbl.offset_top = 380
	lbl.grow_horizontal = Control.GROW_DIRECTION_BOTH
	lbl.add_theme_font_size_override("font_size", 44)
	lbl.add_theme_color_override("font_outline_color", Color("#1d3b66"))
	lbl.add_theme_constant_override("outline_size", 10)
	add_child(lbl)
	info = Label.new()
	info.set_anchors_preset(Control.PRESET_FULL_RECT)
	info.offset_left = 20
	info.offset_right = -20
	info.offset_top = 560
	info.offset_bottom = -20
	info.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	info.add_theme_font_size_override("font_size", 17)
	info.add_theme_color_override("font_color", Color(1, 1, 1))
	info.add_theme_color_override("font_outline_color", Color(0, 0, 0, 0.7))
	info.add_theme_constant_override("outline_size", 5)
	add_child(info)
	var prev := ""
	if FileAccess.file_exists(BOOT):
		prev = FileAccess.get_file_as_string(BOOT).strip_edges()
	G.prev_boot = prev
	if prev != "" and prev != "ok":
		report = true
		info.offset_top = 470
		info.text = "Geçen açılış yarıda kaldı (aşama: %s)\nBu ekranın fotoğrafını çekip gönder:\n\n%s" % [prev, _prev_log()]
		lbl.offset_top = 120
		btns = VBoxContainer.new()
		btns.set_anchors_preset(Control.PRESET_CENTER_TOP)
		btns.offset_top = 230
		btns.grow_horizontal = Control.GROW_DIRECTION_BOTH
		btns.add_theme_constant_override("separation", 12)
		add_child(btns)
		_button("Kayıtla devam et", func(): choice = "devam")
		if FileAccess.file_exists(SAVE):
			_button("Yeni ada başlat (eski kayıt yedeklenir)", func(): choice = "yeni")
			_button("Kaydı kopyala (bana yapıştır)", _copy_save)
	_mark("başlangıç")
	for arg in OS.get_cmdline_user_args():
		if arg.begins_with("--bootshot="):
			_bootshot(arg.split("=")[1])
	print("BOOT başlangıç ", OS.get_name(), " ", OS.get_model_name(), " ", RenderingServer.get_video_adapter_name(), " ", RenderingServer.get_video_adapter_api_version())

func _button(text: String, cb: Callable) -> void:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(560, 72)
	b.add_theme_font_size_override("font_size", 26)
	b.pressed.connect(cb)
	btns.add_child(b)

## Copies the save (without photos) to the clipboard so it can be sent.
func _copy_save() -> void:
	var d = JSON.parse_string(FileAccess.get_file_as_string(SAVE))
	if typeof(d) == TYPE_DICTIONARY:
		for a in d.get("ag", []):
			if a is Dictionary:
				for k in a.keys():
					if a[k] is String and a[k].length() > 300:
						a[k] = ""
		DisplayServer.clipboard_set(JSON.stringify(d))
		info.text = "Kayıt kopyalandı! Sohbete yapıştırıp gönder.\n\n" + info.text
	else:
		DisplayServer.clipboard_set(FileAccess.get_file_as_string(SAVE).left(20000))
		info.text = "Kayıt bozuk görünüyor, kopyalandı.\n\n" + info.text

func _mark(s: String) -> void:
	var f := FileAccess.open(BOOT, FileAccess.WRITE)
	if f:
		f.store_string(s)
		f.close()

func _prev_log() -> String:
	var dir := "user://logs"
	var files := DirAccess.get_files_at(dir)
	var cand := []
	for f in files:
		if f.begins_with("godot") and f != "godot.log" and f.ends_with(".log"):
			cand.append(f)
	cand.sort()
	if cand.is_empty():
		return "(kayıt yok)"
	var txt := FileAccess.get_file_as_string(dir + "/" + cand[-1])
	var lines := txt.split("\n")
	var keep := []
	for l in lines:
		if l.strip_edges() == "" or l.contains("ALSA"):
			continue
		keep.append(l.substr(0, 140))
	return "\n".join(keep.slice(maxi(0, keep.size() - 22)))

func _process(delta: float) -> void:
	t += delta
	lbl.text = "Ada Hayatı" if report else "Ada Hayatı\nYükleniyor" + ".".repeat(1 + int(t * 3.0) % 3)
	# give the screen a few frames to appear before the heavy work starts
	stage += 1
	if stage == 3:
		_mark("veri")
		print("BOOT veri")
		G.load_data()
		_mark("sahne")
		print("BOOT sahne")
		ResourceLoader.load_threaded_request("res://main.tscn")
		started = true
	elif started:
		var st := ResourceLoader.load_threaded_get_status("res://main.tscn")
		if st == ResourceLoader.THREAD_LOAD_LOADED:
			started = false
			_mark("ana")
			print("BOOT ana")
			ready_scene = ResourceLoader.load_threaded_get("res://main.tscn")
		elif st == ResourceLoader.THREAD_LOAD_FAILED or st == ResourceLoader.THREAD_LOAD_INVALID_RESOURCE:
			started = false
			info.text = "Yükleme hatası: %d\n%s" % [st, info.text]
	if ready_scene and (not report or choice != ""):
		if choice == "yeni":
			var bak := "user://ada_kayit_yedek_%d.json" % int(Time.get_unix_time_from_system())
			DirAccess.rename_absolute(SAVE, bak)
			print("BOOT kayıt yedeklendi ", bak)
		var ps := ready_scene
		ready_scene = null
		set_process(false)
		get_tree().change_scene_to_packed(ps)

func _bootshot(path: String) -> void:
	await get_tree().create_timer(1.5).timeout
	await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(path)
	get_tree().quit()
