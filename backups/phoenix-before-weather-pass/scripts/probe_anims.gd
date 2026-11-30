extends SceneTree

func _init() -> void:
	_dump("res://assets/characters/xbot.glb", "walk")
	_dump("res://assets/characters/walking.fbx", "mixamo_com")
	_dump("res://assets/characters/firing rifle.fbx", "mixamo_com")
	quit()

func _dump(path: String, want: String) -> void:
	var scene := load(path) as PackedScene
	var n := scene.instantiate()
	var ap := _find(n)
	print("PATH", path, " list ", ap.get_animation_list() if ap else "none")
	if ap:
		var anim := ap.get_animation(want)
		if anim:
			print("  len", anim.length, " tracks", anim.get_track_count())
			for i in mini(4, anim.get_track_count()):
				print("  ", anim.track_get_path(i))
	n.free()

func _find(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n
	for c in n.get_children():
		var f := _find(c)
		if f:
			return f
	return null
