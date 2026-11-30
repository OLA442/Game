extends CharacterBody3D
## Grounded third-person soldier. Acceleration, not instant arcade velocity.

signal health_changed(current: float, maximum: float)
signal died

@export var max_health := 100.0
var health := 100.0

const WALK := 1.65
const RUN := 3.35
const ACCEL := 7.5
const FRICTION := 9.0
const GRAVITY := 16.0
const JUMP := 4.4
const TURN := 7.0

var _yaw := 0.0
var _pitch := -0.12
var _aiming := false
var _crouch := false
var _step := 0.0
var _dead := false
var _swim_mode := "land"
var _diving := false
var _oxygen := 16.0
var _net_t := 0.0
const OXYGEN_MAX := 16.0
const SWIM_SPEED := 2.15

@onready var _arm: SpringArm3D = $SpringArm
@onready var _cam: Camera3D = $SpringArm/Camera
@onready var _shape: CollisionShape3D = $Collision
@onready var _model: Node3D = $Model
@onready var _weapon: Node = $Weapon
@onready var _foot: AudioStreamPlayer3D = $Footstep

var _anim: AnimationPlayer
var _tree: AnimationTree
var _skel: Skeleton3D
var _capsule: CapsuleShape3D

func _ready() -> void:
	health = max_health
	add_to_group("player")
	_capsule = _shape.shape as CapsuleShape3D
	_anim = _find_player(_model)
	_skel = _find_skel(_model)
	_build_tree()
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	health_changed.emit(health, max_health)

func _unhandled_input(event: InputEvent) -> void:
	if _dead:
		return
	if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		var sens := 0.0022
		_yaw -= event.relative.x * sens
		_pitch = clampf(_pitch - event.relative.y * sens, -0.85, 0.55)
	if event.is_action_pressed("aim"):
		_aiming = true
	if event.is_action_released("aim"):
		_aiming = false
	if event.is_action_pressed("reload"):
		_weapon.start_reload()
	if event.is_action_pressed("interact"):
		_interact()
	if event.is_action_pressed("grenade"):
		_fire_oneshot("grenade_shot")
	if event.is_action_pressed("pause"):
		_toggle_pause()

func _physics_process(delta: float) -> void:
	if _dead:
		return
	var yaw_basis := Basis(Vector3.UP, _yaw)
	var forward := -yaw_basis.z
	var right := yaw_basis.x
	var axis := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	var wish := forward * -axis.y + right * axis.x
	var back := axis.y > 0.1
	var strafe := absf(axis.x) > absf(axis.y) and absf(axis.x) > 0.1
	var water_now := _water_sample()
	var speed := WALK
	if String(water_now.get("mode", "land")) == "swim":
		speed = SWIM_SPEED
	elif Input.is_action_pressed("sprint") and not _aiming and not back and not _crouch:
		speed = RUN
	if back:
		speed *= 0.72
	elif strafe:
		speed *= 0.84
	if _aiming:
		speed *= 0.62
	if _crouch and String(water_now.get("mode", "land")) != "swim":
		speed *= 0.55
	if String(water_now.get("mode", "land")) == "wade":
		speed *= 0.62
	if wish.length() > 0.01:
		wish = wish.normalized() * speed
	var flat := Vector3(velocity.x, 0, velocity.z)
	var rate := ACCEL if wish.length() > 0.1 else FRICTION
	flat = flat.move_toward(wish, rate * delta)
	velocity.x = flat.x
	velocity.z = flat.z
	var water := _water_sample()
	_swim_mode = String(water.get("mode", "land"))
	if _swim_mode == "swim":
		_apply_swim(delta, water)
	elif not is_on_floor():
		velocity.y -= GRAVITY * delta
	else:
		if velocity.y < 0.0:
			velocity.y = -0.5
		if Input.is_action_just_pressed("jump") and not _crouch:
			velocity.y = JUMP * (0.65 if _swim_mode == "wade" else 1.0)
			_fire_oneshot("jump_shot")
		if _oxygen < OXYGEN_MAX:
			_oxygen = minf(OXYGEN_MAX, _oxygen + delta * 2.0)
	_crouch = Input.is_action_pressed("crouch") and is_on_floor() and _swim_mode != "swim"
	_apply_crouch()
	if _model:
		var lean := 0.0
		if _swim_mode == "swim":
			lean = 0.7 if _diving else -0.45
		_model.rotation.x = lerpf(_model.rotation.x, lean, 1.0 - exp(-4.0 * delta))
	if _aiming or wish.length() > 0.15:
		rotation.y = lerp_angle(rotation.y, _yaw, 1.0 - exp(-TURN * delta))
	_arm.rotation.y = _yaw - rotation.y
	_arm.rotation.x = _pitch
	_arm.spring_length = 1.7 if _aiming else 3.15
	_arm.position.y = 1.25 if _crouch else 1.55
	_cam.fov = lerpf(_cam.fov, 48.0 if _aiming else 64.0, 1.0 - exp(-8.0 * delta))
	if _weapon:
		_weapon.aiming = _aiming
	move_and_slide()
	if _swim_mode == "swim":
		var radial := Vector2(global_position.x - 1.0, global_position.z - 7.0)
		var cap := 280.0
		if radial.length() > cap:
			radial = radial.normalized() * cap
			global_position.x = 1.0 + radial.x
			global_position.z = 7.0 + radial.y
			velocity.x = 0.0
			velocity.z = 0.0
	_publish_motion(delta)
	_steps(delta, wish.length())
	if _swim_mode == "swim":
		_drive_anim(Vector3.ZERO, forward, right, speed)
	else:
		_drive_anim(wish, forward, right, speed)

func _water_sample() -> Dictionary:
	var island := get_tree().get_first_node_in_group("island")
	if island and island.has_method("water_at"):
		return island.water_at(global_position)
	return {"mode": "land"}

func _apply_swim(delta: float, water: Dictionary) -> void:
	var surface := float(water.get("surface", -0.35))
	var limit := float(water.get("limit", 280.0))
	var dist := float(water.get("dist", 0.0))
	_diving = Input.is_action_pressed("crouch") and _oxygen > 0.2
	if _diving:
		_oxygen = maxf(0.0, _oxygen - delta)
		velocity.y = move_toward(velocity.y, -2.1, 6.0 * delta)
		if Input.is_action_pressed("jump"):
			velocity.y = 2.3
	else:
		_oxygen = minf(OXYGEN_MAX, _oxygen + delta * 1.3)
		if Input.is_action_pressed("jump"):
			velocity.y = 2.6
		else:
			var float_y := surface - 1.35
			velocity.y = clampf((float_y - global_position.y) * 3.2, -2.2, 2.4)
	if dist > limit:
		var outward := Vector2(global_position.x - 1.0, global_position.z - 7.0)
		if outward.length() > 0.05:
			outward = outward.normalized()
			global_position.x = 1.0 + outward.x * limit
			global_position.z = 7.0 + outward.y * limit
			var slide := Vector2(velocity.x, velocity.z)
			var away := slide.dot(outward)
			if away > 0.0:
				slide -= outward * away
			velocity.x = slide.x
			velocity.z = slide.y
		_swim_hint("The current carries you back toward the island.")
	elif _diving and _oxygen < 4.0:
		_swim_hint("Low air. Release crouch to surface.")
	elif _diving:
		_swim_hint("Diving. Release crouch to surface. Air is limited underwater only.")
	else:
		_swim_hint("Swimming. Crouch dives. Jump rises. No time limit on the surface.")
	var drag := Vector3(velocity.x, 0.0, velocity.z)
	velocity.x = drag.x
	velocity.z = drag.z

func _swim_hint(text: String) -> void:
	var hud := get_tree().get_first_node_in_group("hud")
	if hud == null:
		return
	var hint := hud.get_node_or_null("Margin/VBox/Hint")
	if hint is Label:
		hint.text = text

func _publish_motion(delta: float) -> void:
	if multiplayer.multiplayer_peer == null:
		return
	if multiplayer.multiplayer_peer.get_connection_status() != MultiplayerPeer.CONNECTION_CONNECTED:
		return
	_net_t -= delta
	if _net_t > 0.0:
		return
	_net_t = 0.12
	net_move.rpc(global_position, rotation.y, _swim_mode == "swim", _diving)

@rpc("any_peer", "unreliable_ordered")
func net_move(pos: Vector3, yaw: float, swimming: bool, diving: bool) -> void:
	var sender := multiplayer.get_remote_sender_id()
	if sender == multiplayer.get_unique_id():
		return
	var net := get_node_or_null("/root/Net")
	if net and net.has_method("show_remote"):
		net.show_remote(sender, pos, yaw)
		var puppet := net._puppets.get(sender) as Node3D
		if puppet:
			puppet.set_meta("swimming", swimming)
			puppet.set_meta("diving", diving)

func take_damage(amount: float, _from: Vector3 = Vector3.ZERO) -> void:
	if _dead:
		return
	health = maxf(0.0, health - amount)
	health_changed.emit(health, max_health)
	_fire_oneshot("hit_shot")
	if health <= 0.0:
		_dead = true
		died.emit()
		velocity = Vector3.ZERO

func _steps(delta: float, spd: float) -> void:
	if not is_on_floor() or spd < 0.4:
		_step = 0.0
		return
	_step -= delta
	if _step <= 0.0:
		_step = 0.46 if spd > 2.4 else 0.58
		_foot.pitch_scale = randf_range(0.9, 1.1)
		_foot.play()

func _apply_crouch() -> void:
	if _capsule == null:
		return
	var h := 1.15 if _crouch else 1.7
	_capsule.height = h
	_shape.position.y = h * 0.5

func _interact() -> void:
	var origin := _cam.global_position
	var to := origin + (-_cam.global_transform.basis.z) * 2.4
	var q := PhysicsRayQueryParameters3D.create(origin, to)
	q.exclude = [get_rid()]
	var hit := get_world_3d().direct_space_state.intersect_ray(q)
	if hit.is_empty():
		return
	var n := hit.collider as Node
	while n:
		if n.has_method("interact"):
			n.interact()
			return
		n = n.get_parent()

func _toggle_pause() -> void:
	var paused := not get_tree().paused
	get_tree().paused = paused
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE if paused else Input.MOUSE_MODE_CAPTURED
	var layer := get_tree().get_first_node_in_group("pause_layer")
	if layer:
		layer.visible = paused

func _drive_anim(wish: Vector3, forward: Vector3, right: Vector3, _speed: float) -> void:
	if _tree == null:
		return
	var planar := Vector3(velocity.x, 0.0, velocity.z)
	var blend := Vector2(planar.dot(right) / RUN, planar.dot(forward) / RUN)
	_tree.set("parameters/locomotion/blend_position", blend)
	var aim_amt := 1.0 if _aiming else 0.0
	_tree.set("parameters/move_aim/blend_amount", aim_amt)
	if _weapon and _weapon.reloading:
		_fire_oneshot("reload_shot")

func _fire_oneshot(param: String) -> void:
	if _tree == null:
		return
	_tree.set("parameters/%s/request" % param, AnimationNodeOneShot.ONE_SHOT_REQUEST_FIRE)

func _build_tree() -> void:
	if _anim == null:
		return
	var names := _anim.get_animation_list()
	var space := AnimationNodeBlendSpace2D.new()
	space.min_space = Vector2(-1, -1)
	space.max_space = Vector2(1, 1)
	_point(space, names, "aim_idle", Vector2(0, 0))
	_point(space, names, "walk", Vector2(0, 0.45))
	_point(space, names, "run", Vector2(0, 1))
	_point(space, names, "walk_back", Vector2(0, -0.55))
	_point(space, names, "run_back", Vector2(0, -1))
	_point(space, names, "strafe_left", Vector2(-1, 0.1))
	_point(space, names, "strafe_right", Vector2(1, 0.1))
	var aim := _clip(names, "aim_idle")
	var reload := _clip(names, "reload")
	var jump := _clip(names, "jump")
	var hit := _clip(names, "hit")
	var grenade := _clip(names, "grenade")
	var root := AnimationNodeBlendTree.new()
	root.add_node("locomotion", space, Vector2(0, 80))
	root.add_node("aim", aim, Vector2(0, -40))
	var mix := AnimationNodeBlend2.new()
	root.add_node("move_aim", mix, Vector2(220, 40))
	root.connect_node("move_aim", 0, "locomotion")
	root.connect_node("move_aim", 1, "aim")
	_filter_upper(mix)
	var shot_reload := AnimationNodeOneShot.new()
	shot_reload.fadein_time = 0.1
	shot_reload.fadeout_time = 0.15
	root.add_node("reload_shot", shot_reload, Vector2(420, 40))
	root.add_node("reload_clip", reload, Vector2(420, -40))
	root.connect_node("reload_shot", 0, "move_aim")
	root.connect_node("reload_shot", 1, "reload_clip")
	var shot_jump := AnimationNodeOneShot.new()
	root.add_node("jump_shot", shot_jump, Vector2(620, 40))
	root.add_node("jump_clip", jump, Vector2(620, -40))
	root.connect_node("jump_shot", 0, "reload_shot")
	root.connect_node("jump_shot", 1, "jump_clip")
	var shot_hit := AnimationNodeOneShot.new()
	root.add_node("hit_shot", shot_hit, Vector2(820, 40))
	root.add_node("hit_clip", hit, Vector2(820, -40))
	root.connect_node("hit_shot", 0, "jump_shot")
	root.connect_node("hit_shot", 1, "hit_clip")
	var shot_gren := AnimationNodeOneShot.new()
	root.add_node("grenade_shot", shot_gren, Vector2(1020, 40))
	root.add_node("grenade_clip", grenade, Vector2(1020, -40))
	root.connect_node("grenade_shot", 0, "hit_shot")
	root.connect_node("grenade_shot", 1, "grenade_clip")
	root.connect_node("output", 0, "grenade_shot")
	_tree = AnimationTree.new()
	add_child(_tree)
	_tree.anim_player = _tree.get_path_to(_anim)
	_tree.tree_root = root
	_tree.active = true

func _filter_upper(mix: AnimationNodeBlend2) -> void:
	if _skel == null:
		return
	mix.filter_enabled = true
	for i in _skel.get_bone_count():
		var bn := String(_skel.get_bone_name(i))
		var upper := bn.contains("Spine") or bn.contains("Arm") or bn.contains("Hand") or bn.contains("Head") or bn.contains("Neck") or bn.contains("Shoulder") or bn.contains("Clavicle")
		if upper:
			mix.set_filter_path(NodePath(str(_skel.name) + ":" + bn), true)

func _point(space: AnimationNodeBlendSpace2D, names: PackedStringArray, want: String, pos: Vector2) -> void:
	var node := _clip(names, want)
	space.add_blend_point(node, pos)

func _clip(names: PackedStringArray, want: String) -> AnimationNodeAnimation:
	var node := AnimationNodeAnimation.new()
	var chosen := want
	for n in names:
		if n == want or n.ends_with("/" + want) or n.ends_with(want):
			chosen = n
			break
	if chosen == want and want not in names and names.size() > 0:
		chosen = names[0]
	node.animation = chosen
	return node

func _find_player(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n
	for c in n.get_children():
		var f := _find_player(c)
		if f:
			return f
	return null

func _find_skel(n: Node) -> Skeleton3D:
	if n is Skeleton3D:
		return n
	for c in n.get_children():
		var s := _find_skel(c)
		if s:
			return s
	return null
