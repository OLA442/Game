extends Node3D
## Hitscan rifle. Separate from locomotion. Attach as a child of the soldier.

signal ammo_changed(mag: int, reserve: int)
signal fired
signal reloaded

@export var data: Resource
@export var player_controlled := true

var mag := 30
var reserve := 90
var aiming := false
var reloading := false
var _cool := 0.0
var forced_dir := Vector3.ZERO
var _muzzle: Node3D
var _flash: OmniLight3D
var _audio: AudioStreamPlayer3D
var _reload_audio: AudioStreamPlayer3D

func _ready() -> void:
	if data == null:
		var loaded = load("res://resources/weapons/rifle.tres")
		data = loaded if loaded != null else WeaponData.new()
	mag = int(data.magazine_size)
	reserve = int(data.reserve)
	_audio = AudioStreamPlayer3D.new()
	_audio.stream = load("res://assets/audio/rifle.wav")
	_audio.unit_size = 6.0
	add_child(_audio)
	_reload_audio = AudioStreamPlayer3D.new()
	_reload_audio.stream = load("res://assets/audio/reload.wav")
	add_child(_reload_audio)
	call_deferred("_attach_rifle")
	ammo_changed.emit(mag, reserve)

func _attach_rifle() -> void:
	var skel := _find_skeleton(get_parent())
	if skel == null:
		return
	var bone := "mixamorigRightHand"
	if skel.find_bone(bone) == -1:
		bone = "mixamorig_RightHand"
	if skel.find_bone(bone) == -1:
		for i in skel.get_bone_count():
			var bn := String(skel.get_bone_name(i))
			if bn.ends_with("RightHand") and not bn.contains("Pinky") and not bn.contains("Thumb") and not bn.contains("Index") and not bn.contains("Middle") and not bn.contains("Ring"):
				bone = bn
				break
	var attach := BoneAttachment3D.new()
	attach.bone_name = bone
	skel.add_child(attach)
	var rifle := (load("res://scenes/weapons/rifle.tscn") as PackedScene).instantiate() as Node3D
	# Local grip: stock back, barrel along -Z of the hand.
	rifle.position = Vector3(0.02, 0.08, 0.02)
	rifle.rotation_degrees = Vector3(-80, 0, 90)
	attach.add_child(rifle)
	_muzzle = rifle.get_node_or_null("Muzzle")
	_flash = OmniLight3D.new()
	_flash.light_color = Color(1, 0.75, 0.4)
	_flash.omni_range = 3.5
	_flash.light_energy = 0.0
	if _muzzle:
		_muzzle.add_child(_flash)
	else:
		rifle.add_child(_flash)

func _process(delta: float) -> void:
	_cool = maxf(0.0, _cool - delta)
	if _flash:
		_flash.light_energy = move_toward(_flash.light_energy, 0.0, delta * 40.0)
	if player_controlled and Input.is_action_pressed("fire") and aiming:
		try_fire()
	elif player_controlled and Input.is_action_pressed("fire") and not aiming:
		try_fire()

func try_fire() -> bool:
	if reloading or _cool > 0.0:
		return false
	if mag <= 0:
		start_reload()
		return false
	mag -= 1
	_cool = 60.0 / maxf(60.0, float(data.rounds_per_minute))
	ammo_changed.emit(mag, reserve)
	_audio.play()
	if _flash:
		_flash.light_energy = 6.0
	_ray()
	fired.emit()
	return true

func start_reload() -> void:
	if reloading or mag == int(data.magazine_size) or reserve <= 0:
		return
	reloading = true
	_reload_audio.play()
	await get_tree().create_timer(float(data.reload_seconds)).timeout
	if not is_inside_tree():
		return
	var need := int(data.magazine_size) - mag
	var take := mini(need, reserve)
	mag += take
	reserve -= take
	reloading = false
	ammo_changed.emit(mag, reserve)
	reloaded.emit()

func _ray() -> void:
	var cam := get_viewport().get_camera_3d()
	var origin: Vector3
	var dir: Vector3
	if forced_dir.length() > 0.2:
		origin = global_position + Vector3(0, 1.45, 0)
		dir = forced_dir.normalized()
	elif cam and player_controlled:
		origin = cam.global_position
		dir = -cam.global_transform.basis.z
	elif _muzzle:
		origin = _muzzle.global_position
		dir = -_muzzle.global_transform.basis.z
	else:
		origin = global_position + Vector3(0, 1.4, 0)
		dir = -global_transform.basis.z
	var spread := float(data.aim_spread_deg if aiming else data.spread_deg)
	dir = dir.rotated(Vector3.UP, deg_to_rad(randf_range(-spread, spread)))
	dir = dir.rotated(dir.cross(Vector3.UP).normalized() if dir.cross(Vector3.UP).length() > 0.001 else Vector3.RIGHT, deg_to_rad(randf_range(-spread, spread)))
	var to := origin + dir.normalized() * float(data.range_m)
	var space := get_world_3d().direct_space_state
	var query := PhysicsRayQueryParameters3D.create(origin, to)
	query.collide_with_areas = false
	query.exclude = _exclude()
	var hit := space.intersect_ray(query)
	if hit.is_empty():
		return
	var col: Object = hit.collider
	var node := col as Node
	while node:
		if node.has_method("take_damage"):
			node.take_damage(float(data.damage), hit.position)
			return
		if node.has_method("apply_damage"):
			node.apply_damage(float(data.damage))
			return
		node = node.get_parent()

func _exclude() -> Array[RID]:
	var out: Array[RID] = []
	var body := get_parent()
	if body is CollisionObject3D:
		out.append((body as CollisionObject3D).get_rid())
	return out

func _find_skeleton(n: Node) -> Skeleton3D:
	if n == null:
		return null
	if n is Skeleton3D:
		return n
	for c in n.get_children():
		var s := _find_skeleton(c)
		if s:
			return s
	return null
