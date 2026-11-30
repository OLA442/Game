extends Node3D
## Original low-poly rifle. Not taken from a commercial game.

func _ready() -> void:
	var metal := _mat(Color(0.12, 0.13, 0.14), 0.72, 0.38)
	var dark := _mat(Color(0.05, 0.05, 0.06), 0.15, 0.55)
	var polymer := _mat(Color(0.16, 0.17, 0.15), 0.05, 0.62)
	_box(Vector3(0, 0, -0.18), Vector3(0.045, 0.07, 0.42), metal) # receiver
	_box(Vector3(0, 0.02, -0.52), Vector3(0.02, 0.025, 0.46), metal) # barrel
	_box(Vector3(0, -0.06, -0.02), Vector3(0.03, 0.12, 0.04), polymer) # grip
	_box(Vector3(0, -0.045, 0.16), Vector3(0.035, 0.04, 0.22), polymer) # stock
	_box(Vector3(0, -0.07, -0.16), Vector3(0.028, 0.09, 0.05), dark) # magazine
	_box(Vector3(0, 0.045, -0.12), Vector3(0.012, 0.02, 0.08), dark) # rear sight
	_box(Vector3(0, 0.04, -0.72), Vector3(0.012, 0.018, 0.02), dark) # front sight
	var muzzle := Marker3D.new()
	muzzle.name = "Muzzle"
	muzzle.position = Vector3(0, 0.02, -0.76)
	add_child(muzzle)
	var support := Marker3D.new()
	support.name = "Support"
	support.position = Vector3(0, 0.01, -0.42)
	add_child(support)

func _box(at: Vector3, size: Vector3, mat: Material) -> void:
	var mi := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = size
	mi.mesh = mesh
	mi.position = at
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	add_child(mi)

func _mat(color: Color, metallic: float, roughness: float) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.metallic = metallic
	mat.roughness = roughness
	return mat
