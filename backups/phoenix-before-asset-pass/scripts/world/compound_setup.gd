extends Node3D
## Dresses the imported compound and wires doors, vehicles, and destructibles.

const DoorScript := preload("res://scripts/interactions/door.gd")
const VehicleScript := preload("res://scripts/world/vehicle_health.gd")
const DestructibleScript := preload("res://scripts/destruction/destructible.gd")
const GlassScript := preload("res://scripts/destruction/glass.gd")
const AntiTile := preload("res://shaders/anti_tile.gdshader")
const WindShader := preload("res://shaders/wind.gdshader")

const STATIC_MESHES := ["Mesh_Ground", "Mesh_Walls_Outer", "Mesh_Walls_Inner", "Mesh_Roofs", "Mesh_Floors_Interior"]

func _ready() -> void:
	_collisions(self)
	_dress_materials(self)
	_wire(self)

func _dress_materials(n: Node) -> void:
	if n is MeshInstance3D:
		var mi := n as MeshInstance3D
		var mesh := mi.mesh
		if mesh != null:
			for s in range(mesh.get_surface_count()):
				var mat: Material = mi.get_active_material(s)
				if mat == null:
					mat = mesh.surface_get_material(s)
				_swap_pbr(mi, s, mat)
	for child in n.get_children():
		_dress_materials(child)

func _stochastic() -> bool:
	var settings := get_node_or_null("/root/Settings")
	if settings and settings.has_method("stochastic_enabled"):
		return settings.stochastic_enabled()
	return true

func _swap_pbr(mi: MeshInstance3D, surface: int, mat: Material) -> void:
	var src := mat as StandardMaterial3D
	if src == null:
		return
	var key := src.resource_name
	if key == "":
		key = src.name
	if not key.begins_with("mat_"):
		return
	if key == "mat_foliage" or key == "mat_bark" or key == "mat_dirt_blow" or key == "mat_puddle":
		_swap_wind(mi, surface, src, key)
		return
	if key == "mat_window" or key == "mat_vehicle_glass" or key == "mat_surface_wear":
		return
	if src.albedo_texture == null or src.normal_texture == null:
		return
	var orm: Texture2D = src.roughness_texture
	if orm == null:
		orm = src.metallic_texture
	if orm == null:
		orm = src.ao_texture
	if orm == null:
		return
	var tile := 1.0
	if src.has_meta("tileMeters"):
		tile = 1.0 / maxf(0.05, float(src.get_meta("tileMeters")))
	elif src.uv1_scale.x > 0.001 and absf(src.uv1_scale.x - 1.0) > 0.001:
		tile = src.uv1_scale.x
	var stoch := true
	if src.has_meta("stochastic"):
		stoch = bool(src.get_meta("stochastic"))
	elif key.begins_with("mat_corrugated") or key == "mat_sign_face" or key == "mat_clay_roof" or key == "mat_roof_tiles":
		stoch = false
	if not _stochastic():
		stoch = false
	var nscale := src.normal_scale
	if src.has_meta("normalScale"):
		nscale = float(src.get_meta("normalScale"))
	var sm := ShaderMaterial.new()
	sm.shader = AntiTile
	sm.set_shader_parameter("albedo_tex", src.albedo_texture)
	sm.set_shader_parameter("normal_tex", src.normal_texture)
	sm.set_shader_parameter("orm_tex", orm)
	var tint := src.albedo_color
	if key == "mat_mossy_brick":
		tint = Color(tint.r * 1.9, tint.g * 1.72, tint.b * 1.45)
	sm.set_shader_parameter("albedo_tint", tint)
	sm.set_shader_parameter("tile_scale", tile)
	sm.set_shader_parameter("metallic_factor", src.metallic)
	sm.set_shader_parameter("roughness_factor", src.roughness)
	sm.set_shader_parameter("normal_scale", nscale)
	sm.set_shader_parameter("stochastic", stoch)
	mi.set_surface_override_material(surface, sm)

func _swap_wind(mi: MeshInstance3D, surface: int, src: StandardMaterial3D, key: String) -> void:
	var sm := ShaderMaterial.new()
	sm.shader = WindShader
	sm.set_shader_parameter("albedo_tint", src.albedo_color)
	sm.set_shader_parameter("use_tex", src.albedo_texture != null)
	if src.albedo_texture:
		sm.set_shader_parameter("albedo_tex", src.albedo_texture)
	if src.normal_texture:
		sm.set_shader_parameter("normal_tex", src.normal_texture)
	sm.set_shader_parameter("roughness_value", src.roughness)
	sm.set_shader_parameter("metallic_value", src.metallic)
	if key == "mat_foliage":
		sm.set_shader_parameter("wind_amp", 0.62)
		sm.set_shader_parameter("alpha_cutoff", 0.35)
	elif key == "mat_bark":
		sm.set_shader_parameter("wind_amp", 0.14)
		sm.set_shader_parameter("alpha_cutoff", 0.0)
	elif key == "mat_dirt_blow":
		sm.set_shader_parameter("wind_amp", 0.035)
		sm.set_shader_parameter("ground", 1.0)
	else:
		sm.set_shader_parameter("ripple", 0.012)
		sm.set_shader_parameter("use_tex", false)
		sm.set_shader_parameter("roughness_value", 0.06)
	mi.set_surface_override_material(surface, sm)

func _wire(n: Node) -> void:
	var nm := String(n.name)
	if n is Node3D:
		var parent_name := String(n.get_parent().name) if n.get_parent() else ""
		if nm.begins_with("Door_") and parent_name == "Doors":
			n.set_script(DoorScript)
			n.add_to_group("interactable")
			if nm.ends_with("Right"):
				n.set("open_angle", -1.5708)
			if n.has_meta("openAngle"):
				n.set("open_angle", float(n.get_meta("openAngle")))
			n.call("_ready")
		elif nm.begins_with("Vehicle_") and parent_name == "Vehicles":
			n.set_script(VehicleScript)
			n.call("_ready")
		elif nm.begins_with("Window_"):
			n.set_script(GlassScript)
			n.call("_ready")
			_add_glass_body(n)
		elif parent_name == "Destructibles":
			n.set_script(DestructibleScript)
			n.add_to_group("destructible")
			if nm.begins_with("Barricade"):
				n.set("max_health", 90.0)
				n.set("health", 90.0)
				n.set("heavy", true)
			elif nm.begins_with("Fence_Section_"):
				var suffix := nm.substr(nm.length() - 2, 2)
				if suffix == "08" or suffix == "09" or suffix == "10" or suffix == "11":
					n.set("max_health", 70.0)
					n.set("health", 70.0)
			n.call("_ready")
	for child in n.get_children():
		_wire(child)

func _collisions(n: Node) -> void:
	if n is MeshInstance3D and String(n.name) in STATIC_MESHES:
		_add_trimesh(n)
	elif n is MeshInstance3D and _interactive_mesh(n):
		_add_trimesh(n)
	elif n is Node3D and String(n.name).begins_with("Tree_"):
		var body := StaticBody3D.new()
		body.collision_layer = 1
		var col := CollisionShape3D.new()
		var shape := CylinderShape3D.new()
		shape.radius = 0.42
		shape.height = 4.2
		col.shape = shape
		col.position = Vector3(0, 2.1, 0)
		body.add_child(col)
		n.add_child(body)
	for child in n.get_children():
		_collisions(child)

func _interactive_mesh(n: Node) -> bool:
	var p: Node = n
	while p:
		var nm := String(p.name)
		if nm == "Doors" or nm == "Vehicles" or nm == "Destructibles":
			return true
		p = p.get_parent()
	return false

func _add_glass_body(n: Node3D) -> void:
	var mesh_node := n if n is MeshInstance3D else null
	if mesh_node == null:
		for c in n.get_children():
			if c is MeshInstance3D:
				mesh_node = c
				break
	if mesh_node == null or mesh_node.mesh == null:
		return
	var body := StaticBody3D.new()
	body.name = "GlassBody"
	var col := CollisionShape3D.new()
	col.shape = mesh_node.mesh.create_trimesh_shape()
	body.add_child(col)
	n.add_child(body)

func _add_trimesh(n: MeshInstance3D) -> void:
	if n.mesh == null:
		return
	var body := StaticBody3D.new()
	body.collision_layer = 1
	var col := CollisionShape3D.new()
	col.shape = n.mesh.create_trimesh_shape()
	body.add_child(col)
	n.add_child(body)
