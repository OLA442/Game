extends RigidBody3D
## Thrown frag. The toss animation plays on the soldier. This is the projectile.

var _fuse := 2.15
var _boomed := false
var damage := 70.0

func launch(origin: Vector3, velocity: Vector3) -> void:
	global_position = origin
	linear_velocity = velocity
	angular_velocity = Vector3(4.0, 2.0, 1.0)

func _physics_process(delta: float) -> void:
	_fuse -= delta
	if _fuse <= 0.0:
		_explode()

func _explode() -> void:
	if _boomed:
		return
	_boomed = true
	var light := OmniLight3D.new()
	light.light_color = Color(1.0, 0.5, 0.2)
	light.light_energy = 10.0
	light.omni_range = 8.0
	light.position = global_position
	var host := get_tree().current_scene
	host.add_child(light)
	var tw := host.create_tween()
	tw.tween_property(light, "light_energy", 0.0, 0.35)
	tw.tween_callback(light.queue_free)
	var audio := AudioStreamPlayer3D.new()
	audio.stream = load("res://assets/audio/explode.wav")
	audio.position = global_position
	host.add_child(audio)
	audio.play()
	audio.finished.connect(audio.queue_free)
	var Debris := load("res://scripts/destruction/debris.gd")
	if Debris:
		Debris.spawn(host, global_position, 8, Color(0.35, 0.32, 0.28), 0.8)
	var shape := SphereShape3D.new()
	shape.radius = 4.5
	var query := PhysicsShapeQueryParameters3D.new()
	query.shape = shape
	query.transform = global_transform
	query.collide_with_bodies = true
	var hits := get_world_3d().direct_space_state.intersect_shape(query, 16)
	var seen := {}
	for hit in hits:
		var body: Object = hit.get("collider")
		if body == null or seen.has(body):
			continue
		seen[body] = true
		var node := body as Node
		while node:
			if node.has_method("take_damage"):
				node.take_damage(damage, global_position)
				break
			if node.has_method("apply_damage"):
				node.apply_damage(damage)
				break
			node = node.get_parent()
	queue_free()
