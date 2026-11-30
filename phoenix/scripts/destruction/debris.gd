extends RefCounted
class_name Debris

static func spawn(parent: Node, at: Vector3, count: int, color: Color, scale: float = 1.0) -> void:
	if parent == null:
		return
	for i in count:
		var body := RigidBody3D.new()
		body.collision_layer = 1
		body.collision_mask = 1
		body.mass = 0.4
		var mesh := MeshInstance3D.new()
		var box := BoxMesh.new()
		box.size = Vector3(0.16, 0.07, 0.2) * scale * (0.7 + (i % 3) * 0.2)
		mesh.mesh = box
		var mat := StandardMaterial3D.new()
		mat.albedo_color = color.darkened(0.05 * float(i % 4))
		mat.roughness = 0.85
		mesh.material_override = mat
		body.add_child(mesh)
		var col := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = box.size
		col.shape = shape
		body.add_child(col)
		body.position = at + Vector3(float(i % 3) * 0.15, 0.4 + float(i) * 0.05, float(i % 2) * 0.12)
		parent.add_child(body)
		var kick := Vector3(sin(float(i)), 1.2, cos(float(i) * 1.7)).normalized() * (3.5 + float(i % 4))
		body.apply_impulse(kick)
		var timer := parent.get_tree().create_timer(6.0)
		timer.timeout.connect(body.queue_free)
