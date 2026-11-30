extends Node3D
## Attach to the imported Environment root (or instance this scene).
## Applies the anti-tile shader, hides inactive damage states, and wires scripts.

const DoorScript := preload("res://godot/door.gd")
const VehicleScript := preload("res://godot/vehicle_health.gd")
const DestructibleScript := preload("res://godot/destructible.gd")
const AntiTile := preload("res://godot/anti_tile.gdshader")

func _ready() -> void:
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

func _swap_pbr(mi: MeshInstance3D, surface: int, mat: Material) -> void:
	var src := mat as StandardMaterial3D
	if src == null:
		return
	var key := src.resource_name
	if key == "":
		key = src.name
	if not key.begins_with("mat_"):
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
	elif key.begins_with("mat_corrugated") or key == "mat_sign_face":
		stoch = false
	var nscale := src.normal_scale
	if src.has_meta("normalScale"):
		nscale = float(src.get_meta("normalScale"))
	var sm := ShaderMaterial.new()
	sm.shader = AntiTile
	sm.set_shader_parameter("albedo_tex", src.albedo_texture)
	sm.set_shader_parameter("normal_tex", src.normal_texture)
	sm.set_shader_parameter("orm_tex", orm)
	sm.set_shader_parameter("albedo_tint", src.albedo_color)
	sm.set_shader_parameter("tile_scale", tile)
	sm.set_shader_parameter("metallic_factor", src.metallic)
	sm.set_shader_parameter("roughness_factor", src.roughness)
	sm.set_shader_parameter("normal_scale", nscale)
	sm.set_shader_parameter("stochastic", stoch)
	mi.set_surface_override_material(surface, sm)

func _wire(n: Node) -> void:
	var nm := String(n.name)
	if n is Node3D:
		var parent_name := String(n.get_parent().name) if n.get_parent() else ""
		if nm.begins_with("Door_") and parent_name == "Doors":
			n.set_script(DoorScript)
			if nm.ends_with("Right"):
				n.set("open_angle", -1.5708)
			if n.has_meta("openAngle"):
				n.set("open_angle", float(n.get_meta("openAngle")))
			n.call("_ready")
		elif nm.begins_with("Vehicle_") and parent_name == "Vehicles":
			n.set_script(VehicleScript)
			n.call("_ready")
		elif parent_name == "Destructibles":
			n.set_script(DestructibleScript)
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
