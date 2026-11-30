extends Node3D
## Vehicle_* root. Children: Vehicle_Normal, Vehicle_Damaged, Vehicle_Destroyed.
## INTACT > 70, DAMAGED > 40, CRITICAL > 0, DESTROYED at 0.

@export var max_health := 100.0
@export var health := 100.0

var _normal: Node3D
var _damaged: Node3D
var _destroyed: Node3D
var _smoke: GPUParticles3D
var _exploded := false

signal exploded
signal state_changed(state: String)

func _ready() -> void:
	add_to_group("vehicle")
	_normal = get_node_or_null("Vehicle_Normal")
	_damaged = get_node_or_null("Vehicle_Damaged")
	_destroyed = get_node_or_null("Vehicle_Destroyed")
	_apply_state()

func apply_damage(amount: float) -> void:
	if health <= 0.0:
		return
	health = maxf(0.0, health - amount)
	_apply_state()
	if health <= 0.0:
		_boom()

func _apply_state() -> void:
	var state := "intact"
	if health <= 0.0:
		state = "destroyed"
	elif health <= 40.0:
		state = "critical"
	elif health < 70.0:
		state = "damaged"
	_set_visible(_normal, state == "intact")
	_set_visible(_damaged, state == "damaged" or state == "critical")
	_set_visible(_destroyed, state == "destroyed")
	if state == "critical" or state == "destroyed":
		_ensure_smoke()
		_smoke.emitting = true
	state_changed.emit(state)

func _boom() -> void:
	if _exploded:
		return
	_exploded = true
	exploded.emit()
	var light := OmniLight3D.new()
	light.light_color = Color(1.0, 0.45, 0.15)
	light.omni_range = 9.0
	light.light_energy = 8.0
	add_child(light)
	var tw := create_tween()
	tw.tween_property(light, "light_energy", 0.0, 0.45)
	var audio := AudioStreamPlayer3D.new()
	audio.stream = load("res://assets/audio/explode.wav")
	audio.unit_size = 8.0
	add_child(audio)
	audio.play()
	_splash_damage()

func _splash_damage() -> void:
	var world := get_world_3d()
	if world == null:
		return
	var shape := SphereShape3D.new()
	shape.radius = 5.5
	var query := PhysicsShapeQueryParameters3D.new()
	query.shape = shape
	query.transform = global_transform
	query.collide_with_areas = false
	query.collide_with_bodies = true
	var hits := world.direct_space_state.intersect_shape(query, 24)
	var seen := {}
	for hit in hits:
		var body: Object = hit.get("collider")
		if body == null or seen.has(body):
			continue
		seen[body] = true
		var node := body as Node
		while node:
			if node.has_method("apply_damage") and node != self:
				node.apply_damage(40.0)
				break
			if node.has_method("take_damage") and node != self:
				node.take_damage(40.0, global_position)
				break
			node = node.get_parent()

func _ensure_smoke() -> void:
	if _smoke:
		return
	_smoke = GPUParticles3D.new()
	_smoke.amount = 16
	_smoke.lifetime = 1.4
	_smoke.explosiveness = 0.05
	var mat := ParticleProcessMaterial.new()
	mat.direction = Vector3(0, 1, 0)
	mat.spread = 18.0
	mat.initial_velocity_min = 0.4
	mat.initial_velocity_max = 1.2
	mat.gravity = Vector3(0, 0.4, 0)
	mat.scale_min = 0.4
	mat.scale_max = 1.1
	_smoke.process_material = mat
	_smoke.draw_pass_1 = QuadMesh.new()
	_smoke.position.y = 1.2
	add_child(_smoke)

func _set_visible(n: Node3D, on: bool) -> void:
	if n:
		n.visible = on
