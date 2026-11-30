extends Node3D
## Island around the existing compound. The compound GLB is not modified.
## Land stays above the river. Water is a finite disc hidden past the fog.

const CENTER := Vector2(1.0, 7.0)
const SURFACE := -0.35
const SWIM_LIMIT := 480.0
const APRON := preload("res://shaders/anti_tile.gdshader")
const WALL := preload("res://weather/shaders/island_surface.gdshader")
const GLASS := preload("res://weather/shaders/glass.gdshader")
const WATER := preload("res://weather/shaders/river.gdshader")
const DOOR := preload("res://scripts/interactions/door.gd")

var _water_mat: ShaderMaterial

func shore_radius(ang: float) -> float:
	var r := 148.0
	r += 22.0 * sin(ang * 2.0 + 0.4)
	r += 12.0 * sin(ang * 3.0 - 0.6)
	r += 34.0 * exp(-pow(wrapf(ang - 1.1, -PI, PI), 2.0) / 0.22)
	r += 28.0 * exp(-pow(wrapf(ang + 1.3, -PI, PI), 2.0) / 0.28)
	r -= 26.0 * exp(-pow(wrapf(ang - 0.4, -PI, PI), 2.0) / 0.05)
	r -= 18.0 * exp(-pow(wrapf(ang - 2.2, -PI, PI), 2.0) / 0.04)
	return maxf(118.0, r)

func terrain_height(x: float, z: float) -> float:
	var d := Vector2(x, z).distance_to(CENTER)
	var ang := atan2(z - CENTER.y, x - CENTER.x)
	var shore := shore_radius(ang)
	var h := 0.05
	var hill := Vector2(x + 58.0, z - 18.0).length()
	if hill < 22.0:
		h += 6.2 * pow(1.0 - hill / 22.0, 1.55)
	if d < shore - 10.0:
		return h
	if d < shore:
		var t := (d - (shore - 10.0)) / 10.0
		return lerpf(h, -0.22, t * t)
	var u := clampf((d - shore) / 14.0, 0.0, 1.0)
	u = u * u * (3.0 - 2.0 * u)
	return lerpf(-0.28, -3.7, u)

func water_at(p: Vector3) -> Dictionary:
	var d := Vector2(p.x, p.z).distance_to(CENTER)
	var ang := atan2(p.z - CENTER.y, p.x - CENTER.x)
	var shore := shore_radius(ang)
	var bed := terrain_height(p.x, p.z)
	var depth := SURFACE - bed
	var mode := "land"
	if d > shore - 0.6 and p.y < SURFACE + 0.05 and depth > 0.22:
		mode = "wade" if depth < 1.05 else "swim"
	return {
		"mode": mode,
		"surface": SURFACE,
		"bed": bed,
		"depth": depth,
		"dist": d,
		"limit": SWIM_LIMIT,
	}

func _ready() -> void:
	add_to_group("island")
	var walk := Node3D.new()
	walk.name = "Walkable"
	add_child(walk)
	var swim := Node3D.new()
	swim.name = "SwimCollision"
	add_child(swim)
	_build_land(walk)
	_build_bed(swim)
	_build_water()
	var detail := _detail()
	var concrete := _wall_mat("cracked_concrete", 0.48, 1.35, 1.05, 1.05, detail)
	var block := _wall_mat("clay_block", 0.58, 1.0, 1.08, 1.1, detail)
	var brick := _wall_mat("mossy_brick", 0.62, 1.0, 2.05, 1.15, detail, Color(1.04, 0.98, 0.9))
	var stone := _wall_mat("sandstone", 0.42, 1.0, 1.06, 0.95, detail)
	var peel := _wall_mat("peeling_paint", 0.62, 0.92, 1.1, 0.85, detail)
	var wood := _wall_mat("wood_floor", 0.85, 1.12, 1.05, 0.8, detail)
	var plank := _wall_mat("worn_planks", 0.8, 1.05, 1.04, 1.0, detail)
	var clay_roof := _wall_mat("clay_roof", 0.7, 0.95, 1.06, 1.1, detail)
	var timber := _wall_mat("timber", 0.75, 1.0, 1.08, 0.95, detail)
	var metal := _env_mat("corrugated", 0.85, 0.82, 1.0, 1.2, detail, Color(0.82, 0.84, 0.82), 0.0)
	var rust := _env_mat("corrugated_rust", 0.8, 1.0, 1.05, 1.15, detail, Color(0.9, 0.84, 0.75), 0.1)
	_barracks(walk, concrete, peel, wood, clay_roof, timber)
	_house(walk, brick, peel, wood, clay_roof, timber)
	_workshop(walk, concrete, metal, timber)
	_warehouse(walk, stone, rust, timber)
	_checkpoint(walk, block, timber, plank)
	_pier(walk, plank, timber)
	_roads(walk, concrete)
	_natural(walk, stone)
	_cover(walk, stone, plank)
	_spawn_markers()
	var wx := get_node_or_null("/root/MultiplayerWeather")
	if wx and wx.has_signal("weather_applied"):
		wx.weather_applied.connect(func(_id): _tint_water())
	_tint_water()
	print("ISLAND_READY shore_min ", _shore_min(), " water_radius 3200 swim_limit ", SWIM_LIMIT)

func _shore_min() -> float:
	var m := 999.0
	for i in 36:
		m = minf(m, shore_radius(TAU * float(i) / 36.0))
	return m

func _detail() -> float:
	var settings := get_node_or_null("/root/Settings")
	if settings and settings.quality == "low":
		return 0.0
	return 1.0

func _tint_water() -> void:
	if _water_mat == null:
		return
	var wx := get_node_or_null("/root/MultiplayerWeather")
	if wx and wx.profile_id != "":
		var profile: Resource = wx.profile()
		_water_mat.set_shader_parameter("storm", profile.wetness)
		_water_mat.set_shader_parameter("sun_tint", Vector3(profile.sun_color.r, profile.sun_color.g, profile.sun_color.b))
		_water_mat.set_shader_parameter("detail", _detail())

func _wall_mat(tex_name: String, tile: float, rough: float, gain: float, normal_scale: float, detail: float, tint: Color = Color.WHITE) -> Material:
	var base := "res://assets/textures/building/%s" % tex_name
	return _pbr(base + "_diff.jpg", base + "_nor.jpg", base + "_arm.jpg", tile, rough, gain, normal_scale, detail, tint, 0.0)

func _env_mat(stem: String, tile: float, rough: float, gain: float, normal_scale: float, detail: float, tint: Color, metal_bias: float) -> Material:
	var base := "res://assets/environment/Godot4_FPS_Environment_%s" % stem
	return _pbr(base + "_diff.jpg", base + "_nor.jpg", base + "_arm.jpg", tile, rough, gain, normal_scale, detail, tint, metal_bias)

func _pbr(diff: String, nor: String, arm: String, tile: float, rough: float, gain: float, normal_scale: float, detail: float, tint: Color, metal_bias: float) -> Material:
	var mat := ShaderMaterial.new()
	mat.shader = WALL
	mat.set_shader_parameter("albedo_tex", load(diff))
	mat.set_shader_parameter("normal_tex", load(nor))
	mat.set_shader_parameter("orm_tex", load(arm))
	mat.set_shader_parameter("albedo_tint", Vector3(tint.r, tint.g, tint.b))
	mat.set_shader_parameter("tile_scale", tile)
	mat.set_shader_parameter("roughness_factor", rough)
	mat.set_shader_parameter("albedo_gain", gain)
	mat.set_shader_parameter("normal_scale", normal_scale)
	mat.set_shader_parameter("metallic_bias", metal_bias)
	mat.set_shader_parameter("detail", detail)
	return mat

func _glass_pane(parent: Node, pos: Vector3, size: Vector3) -> void:
	var inst := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = size
	var mat := ShaderMaterial.new()
	mat.shader = GLASS
	mesh.material = mat
	inst.mesh = mesh
	inst.position = pos
	inst.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(inst)

func _inside_pad(x: float, z: float) -> bool:
	return x > -47.0 and x < 49.0 and z > -28.5 and z < 43.0

func _build_land(parent: Node3D) -> void:
	var mat := ShaderMaterial.new()
	mat.shader = APRON
	mat.set_shader_parameter("albedo_tex", load("res://assets/textures/ground/dirt_diff.jpg"))
	mat.set_shader_parameter("normal_tex", load("res://assets/textures/ground/dirt_nor.jpg"))
	mat.set_shader_parameter("orm_tex", load("res://assets/textures/ground/dirt_arm.jpg"))
	mat.set_shader_parameter("albedo_tint", Vector3(0.78, 0.7, 0.58))
	mat.set_shader_parameter("tile_scale", 0.45)
	mat.set_shader_parameter("stochastic", _detail() > 0.5)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var step := 7.0 if _detail() < 0.5 else 4.5
	var x := -230.0
	while x < 250.0:
		var z := -220.0
		while z < 260.0:
			if not (_inside_pad(x, z) and _inside_pad(x + step, z) and _inside_pad(x, z + step) and _inside_pad(x + step, z + step)):
				var d := Vector2(x + step * 0.5, z + step * 0.5).distance_to(CENTER)
				var ang := atan2(z - CENTER.y, x - CENTER.x)
				if d < shore_radius(ang) + 17.0:
					_quad(st, x, z, step)
			z += step
		x += step
	st.generate_normals()
	var mesh := st.commit()
	mesh.surface_set_material(0, mat)
	_mesh_body(parent, "Apron", mesh, true)

func _build_bed(parent: Node3D) -> void:
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.28, 0.26, 0.2)
	mat.roughness = 1.0
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var seg := 40
	var rings := 8
	for j in rings:
		for i in seg:
			var a0 := TAU * float(i) / float(seg)
			var a1 := TAU * float(i + 1) / float(seg)
			var r0 := lerpf(15.0, 300.0, float(j) / float(rings))
			var r1 := lerpf(15.0, 300.0, float(j + 1) / float(rings))
			_bed_tri(st, a0, r0, a1, r0, a1, r1)
			_bed_tri(st, a0, r0, a1, r1, a0, r1)
	st.generate_normals()
	var mesh := st.commit()
	mesh.surface_set_material(0, mat)
	_mesh_body(parent, "SeaBed", mesh, true)

func _bed_tri(st: SurfaceTool, a: float, ra: float, b: float, rb: float, c: float, rc: float) -> void:
	st.add_vertex(_bed_vertex(a, ra))
	st.add_vertex(_bed_vertex(b, rb))
	st.add_vertex(_bed_vertex(c, rc))

func _bed_vertex(ang: float, extra: float) -> Vector3:
	var shore := shore_radius(ang)
	var r := shore + extra
	var x := CENTER.x + cos(ang) * r
	var z := CENTER.y + sin(ang) * r
	return Vector3(x, terrain_height(x, z) - 0.05, z)

func _quad(st: SurfaceTool, x: float, z: float, step: float) -> void:
	var y00 := terrain_height(x, z)
	var y01 := terrain_height(x, z + step)
	var y11 := terrain_height(x + step, z + step)
	var y10 := terrain_height(x + step, z)
	st.set_uv(Vector2(x, z))
	st.add_vertex(Vector3(x, y00, z))
	st.set_uv(Vector2(x, z + step))
	st.add_vertex(Vector3(x, y01, z + step))
	st.set_uv(Vector2(x + step, z + step))
	st.add_vertex(Vector3(x + step, y11, z + step))
	st.set_uv(Vector2(x, z))
	st.add_vertex(Vector3(x, y00, z))
	st.set_uv(Vector2(x + step, z + step))
	st.add_vertex(Vector3(x + step, y11, z + step))
	st.set_uv(Vector2(x + step, z))
	st.add_vertex(Vector3(x + step, y10, z))

func _build_water() -> void:
	var mat := ShaderMaterial.new()
	mat.shader = WATER
	mat.set_shader_parameter("island_center", CENTER)
	mat.set_shader_parameter("detail", _detail())
	_water_mat = mat
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var seg := 28 if _detail() < 0.5 else 36
	var rings := 4 if _detail() < 0.5 else 6
	for j in rings:
		for i in seg:
			var a0 := TAU * float(i) / float(seg)
			var a1 := TAU * float(i + 1) / float(seg)
			var r0 := lerpf(30.0, 3200.0, float(j) / float(rings))
			var r1 := lerpf(30.0, 3200.0, float(j + 1) / float(rings))
			st.add_vertex(_water_vertex(a0, r0))
			st.add_vertex(_water_vertex(a1, r0))
			st.add_vertex(_water_vertex(a1, r1))
			st.add_vertex(_water_vertex(a0, r0))
			st.add_vertex(_water_vertex(a1, r1))
			st.add_vertex(_water_vertex(a0, r1))
	var mesh := st.commit()
	mesh.surface_set_material(0, mat)
	var inst := MeshInstance3D.new()
	inst.name = "River"
	inst.mesh = mesh
	inst.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	inst.position.y = SURFACE
	add_child(inst)

func _water_vertex(ang: float, radius: float) -> Vector3:
	return Vector3(CENTER.x + cos(ang) * radius, 0.0, CENTER.y + sin(ang) * radius)

func _mesh_body(parent: Node3D, node_name: String, mesh: Mesh, collide: bool) -> void:
	var body := StaticBody3D.new()
	body.name = node_name
	body.collision_layer = 1
	body.collision_mask = 0
	if collide:
		var shape := CollisionShape3D.new()
		shape.shape = mesh.create_trimesh_shape()
		body.add_child(shape)
	var inst := MeshInstance3D.new()
	inst.mesh = mesh
	body.add_child(inst)
	parent.add_child(body)

func _body(parent: Node3D, node_name: String) -> StaticBody3D:
	var body := StaticBody3D.new()
	body.name = node_name
	body.collision_layer = 1
	parent.add_child(body)
	return body

func _solid(body: StaticBody3D, pos: Vector3, size: Vector3, mat: Material) -> void:
	if size.x < 0.04 or size.y < 0.04 or size.z < 0.04:
		return
	var shape := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = size
	shape.shape = box
	shape.position = pos
	body.add_child(shape)
	var inst := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = size
	mesh.material = mat
	inst.mesh = mesh
	inst.position = pos
	body.add_child(inst)

func _wall_x(body: StaticBody3D, x0: float, x1: float, z: float, y0: float, y1: float, thick: float, mat: Material, holes: Array) -> void:
	_wall(body, x0, x1, z, y0, y1, thick, mat, holes, true)

func _wall_z(body: StaticBody3D, z0: float, z1: float, x: float, y0: float, y1: float, thick: float, mat: Material, holes: Array) -> void:
	_wall(body, z0, z1, x, y0, y1, thick, mat, holes, false)

func _wall(body: StaticBody3D, a0: float, a1: float, fixed: float, y0: float, y1: float, thick: float, mat: Material, holes: Array, along_x: bool) -> void:
	var pts: Array[float] = [a0, a1]
	for h in holes:
		pts.append(clampf(float(h[0]), a0, a1))
		pts.append(clampf(float(h[1]), a0, a1))
	pts.sort()
	var cursor := -9999.0
	var unique: Array[float] = []
	for v in pts:
		if absf(v - cursor) > 0.03:
			unique.append(v)
			cursor = v
	for i in unique.size() - 1:
		var a: float = unique[i]
		var b: float = unique[i + 1]
		var mid := (a + b) * 0.5
		var hole: Array = []
		for h in holes:
			if mid > float(h[0]) and mid < float(h[1]):
				hole = h
				break
		if hole.is_empty():
			_span(body, a, b, fixed, y0, y1, thick, mat, along_x)
		else:
			_span(body, a, b, fixed, y0, minf(y1, float(hole[2])), thick, mat, along_x)
			_span(body, a, b, fixed, maxf(y0, float(hole[3])), y1, thick, mat, along_x)

func _span(body: StaticBody3D, a: float, b: float, fixed: float, y0: float, y1: float, thick: float, mat: Material, along_x: bool) -> void:
	if b - a < 0.05 or y1 - y0 < 0.05:
		return
	var pos := Vector3((a + b) * 0.5, (y0 + y1) * 0.5, fixed) if along_x else Vector3(fixed, (y0 + y1) * 0.5, (a + b) * 0.5)
	var size := Vector3(b - a, y1 - y0, thick) if along_x else Vector3(thick, y1 - y0, b - a)
	_solid(body, pos, size, mat)

func _slab(body: StaticBody3D, x0: float, x1: float, z0: float, z1: float, y: float, thick: float, mat: Material, hole: Array) -> void:
	if hole.is_empty():
		_solid(body, Vector3((x0 + x1) * 0.5, y, (z0 + z1) * 0.5), Vector3(x1 - x0, thick, z1 - z0), mat)
		return
	_solid(body, Vector3((x0 + float(hole[0])) * 0.5, y, (z0 + z1) * 0.5), Vector3(float(hole[0]) - x0, thick, z1 - z0), mat)
	_solid(body, Vector3((float(hole[1]) + x1) * 0.5, y, (z0 + z1) * 0.5), Vector3(x1 - float(hole[1]), thick, z1 - z0), mat)
	_solid(body, Vector3((float(hole[0]) + float(hole[1])) * 0.5, y, (z0 + float(hole[2])) * 0.5), Vector3(float(hole[1]) - float(hole[0]), thick, float(hole[2]) - z0), mat)
	_solid(body, Vector3((float(hole[0]) + float(hole[1])) * 0.5, y, (float(hole[3]) + z1) * 0.5), Vector3(float(hole[1]) - float(hole[0]), thick, z1 - float(hole[3])), mat)

func _ramp(body: StaticBody3D, x: float, z0: float, z1: float, y0: float, y1: float, width: float) -> void:
	var rise := y1 - y0
	var run := z1 - z0
	var length := Vector2(run, rise).length()
	var shape := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(width, 0.16, length)
	shape.shape = box
	shape.position = Vector3(x, (y0 + y1) * 0.5, (z0 + z1) * 0.5)
	shape.rotation.x = -atan2(rise, run)
	body.add_child(shape)

func _door(parent: Node, hinge_pos: Vector3, width: float, height: float, mat: Material, yaw: float) -> void:
	var hinge := Node3D.new()
	hinge.position = hinge_pos
	hinge.rotation.y = yaw
	hinge.set_script(DOOR)
	var inst := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = Vector3(width, height, 0.06)
	mesh.material = mat
	inst.mesh = mesh
	inst.position = Vector3(width * 0.5, height * 0.5, 0.0)
	hinge.add_child(inst)
	var shape_body := StaticBody3D.new()
	shape_body.collision_layer = 1
	var shape := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(width, height, 0.08)
	shape.shape = box
	shape.position = inst.position
	shape_body.add_child(shape)
	hinge.add_child(shape_body)
	parent.add_child(hinge)

func _barracks(parent: Node3D, wall: Material, inner: Material, floor_mat: Material, roof: Material, door_mat: Material) -> void:
	var body := _body(parent, "Barracks")
	var x0 := 58.0
	var x1 := 74.0
	var z0 := -2.0
	var z1 := 10.0
	var t := 0.28
	var h := 3.15
	_solid(body, Vector3((x0 + x1) * 0.5, 0.12, (z0 + z1) * 0.5), Vector3(17.2, 0.24, 13.2), wall)
	for corner in [Vector3(x0, h, z0), Vector3(x1, h, z0), Vector3(x0, h, z1), Vector3(x1, h, z1)]:
		_solid(body, corner, Vector3(0.42, h * 2.0, 0.42), wall)
	var door := [63.2, 64.5, 0.0, 2.2]
	var win_s := [68.4, 70.2, 1.05, 2.25]
	_wall_x(body, x0, x1, z0, 0.0, h, t, wall, [door, win_s])
	_wall_x(body, x0, x1, z1, 0.0, h, t, wall, [[60.5, 62.4, 1.05, 2.25], [69.0, 71.2, 1.05, 2.25]])
	_wall_z(body, z0, z1, x0, 0.0, h, t, wall, [[2.2, 4.2, 1.05, 2.25]])
	_wall_z(body, z0, z1, x1, 0.0, h, t, wall, [[1.5, 3.6, 1.05, 2.25], [6.2, 8.2, 1.05, 2.25]])
	var hatch := [60.2, 62.6, 0.4, 5.2]
	_slab(body, x0, x1, z0, z1, h, 0.22, floor_mat, hatch)
	_ramp(body, 61.4, 0.5, 5.0, 0.15, h, 1.15)
	for i in 14:
		_solid(body, Vector3(61.4, 0.1 + float(i) * 0.22, 0.7 + float(i) * 0.32), Vector3(1.15, 0.08, 0.32), floor_mat)
	_wall_x(body, x0 + t, x1 - t, 4.0, h, h * 2.0, 0.16, inner, [[66.0, 67.3, h, h + 2.15]])
	_wall_x(body, x0, x1, z0, h, h * 2.0, t, wall, [[68.6, 70.6, h + 1.0, h + 2.2]])
	_wall_x(body, x0, x1, z1, h, h * 2.0, t, wall, [[61.0, 63.2, h + 1.0, h + 2.2], [69.2, 71.4, h + 1.0, h + 2.2]])
	_wall_z(body, z0, z1, x0, h, h * 2.0, t, wall, [[h + 1.6, h + 3.6, h + 1.0, h + 2.2]])
	_wall_z(body, z0, z1, x1, h, h * 2.0, t, wall, [[h + 2.0, h + 4.4, h + 1.0, h + 2.2]])
	_slab(body, x0 - 0.4, x1 + 0.4, z0 - 0.45, z1 + 0.45, h * 2.0 + 0.08, 0.16, roof, [60.3, 62.4, 0.5, 4.8])
	_ramp(body, 61.4, 0.6, 4.6, h + 0.2, h * 2.0 + 0.2, 1.05)
	_solid(body, Vector3((x0 + x1) * 0.5, h + 0.08, (z0 + z1) * 0.5), Vector3(0.28, 0.16, z1 - z0), wall)
	_door(parent, Vector3(63.2, 0.0, z0 - 0.18), 1.25, 2.15, door_mat, 0.0)
	_glass_pane(parent, Vector3(69.3, 1.65, z0), Vector3(1.7, 1.12, 0.02))
	_glass_pane(parent, Vector3(61.45, 1.65, z1), Vector3(1.8, 1.12, 0.02))
	_glass_pane(parent, Vector3(70.1, 1.65, z1), Vector3(2.1, 1.12, 0.02))
	_glass_pane(parent, Vector3(x0, 1.65, 3.2), Vector3(0.02, 1.12, 1.9))
	_glass_pane(parent, Vector3(x1, 1.65, 2.55), Vector3(0.02, 1.12, 2.0))
	_glass_pane(parent, Vector3(x1, 1.65, 7.2), Vector3(0.02, 1.12, 1.9))
	_glass_pane(parent, Vector3(69.6, h + 1.6, z0), Vector3(1.9, 1.12, 0.02))
	_glass_pane(parent, Vector3(62.1, h + 1.6, z1), Vector3(2.1, 1.12, 0.02))
	_glass_pane(parent, Vector3(70.3, h + 1.6, z1), Vector3(2.1, 1.12, 0.02))

func _house(parent: Node3D, wall: Material, inner: Material, floor_mat: Material, roof: Material, door_mat: Material) -> void:
	var body := _body(parent, "House")
	var x0 := -70.0
	var x1 := -58.0
	var z0 := -12.0
	var z1 := -2.0
	var h := 3.0
	var t := 0.26
	_solid(body, Vector3((x0 + x1) * 0.5, 0.1, (z0 + z1) * 0.5), Vector3(13.0, 0.2, 11.0), wall)
	_wall_x(body, x0, x1, z1, 0.0, h, t, wall, [[-64.6, -63.3, 0.0, 2.1], [-60.4, -58.8, 1.0, 2.15]])
	_wall_x(body, x0, x1, z0, 0.0, h, t, wall, [[-68.2, -66.2, 1.0, 2.15]])
	_wall_z(body, z0, z1, x0, 0.0, h, t, wall, [[-9.2, -7.0, 1.0, 2.15]])
	_wall_z(body, z0, z1, x1, 0.0, h, t, wall, [[-8.0, -5.2, 1.0, 2.15]])
	_wall_z(body, z0 + t, z1 - t, -64.0, 0.0, h, 0.16, inner, [[-8.5, -7.2, 0.0, 2.05]])
	_slab(body, x0, x1, z0, z1, 0.08, 0.12, floor_mat, [])
	_slab(body, x0 - 0.35, x1 + 0.35, z0 - 0.4, z1 + 0.4, h + 0.06, 0.14, roof, [])
	_door(parent, Vector3(-64.6, 0.0, z1 + 0.16), 1.2, 2.05, door_mat, 0.0)
	_glass_pane(parent, Vector3(-59.6, 1.55, z1), Vector3(1.5, 1.05, 0.02))
	_glass_pane(parent, Vector3(-67.2, 1.55, z0), Vector3(1.9, 1.05, 0.02))
	_glass_pane(parent, Vector3(x0, 1.55, -8.1), Vector3(0.02, 1.05, 2.1))
	_glass_pane(parent, Vector3(x1, 1.55, -6.6), Vector3(0.02, 1.05, 2.7))

func _workshop(parent: Node3D, wall: Material, roof: Material, door_mat: Material) -> void:
	var body := _body(parent, "Workshop")
	var x0 := -4.0
	var x1 := 16.0
	var z0 := -62.0
	var z1 := -50.0
	var h := 4.2
	var t := 0.26
	_solid(body, Vector3((x0 + x1) * 0.5, 0.1, (z0 + z1) * 0.5), Vector3(21.0, 0.2, 13.2), wall)
	_wall_x(body, x0, x1, z0, 0.0, h, t, wall, [[0.5, 3.0, 1.05, 2.3], [8.0, 11.0, 1.05, 2.3]])
	_wall_x(body, x0, x1, z1, 0.35, h, t, wall, [[-2.2, 14.2, 0.35, h]])
	_wall_z(body, z0, z1, x0, 0.0, h, t, wall, [])
	_wall_z(body, z0, z1, x1, 0.0, h, t, wall, [[-58.0, -55.0, 0.0, 2.7]])
	_slab(body, x0 - 0.5, x1 + 0.5, z0 - 0.4, z1 + 0.5, h, 0.12, roof, [])
	_door(parent, Vector3(x1 + 0.16, 0.0, -58.0), 1.15, 2.55, door_mat, PI * 0.5)
	_glass_pane(parent, Vector3(1.75, 1.67, z0), Vector3(2.4, 1.15, 0.02))
	_glass_pane(parent, Vector3(9.5, 1.67, z0), Vector3(2.9, 1.15, 0.02))

func _warehouse(parent: Node3D, wall: Material, roof: Material, door_mat: Material) -> void:
	var body := _body(parent, "Warehouse")
	var x0 := -8.0
	var x1 := 14.0
	var z0 := 52.0
	var z1 := 68.0
	var h := 5.4
	var t := 0.32
	_solid(body, Vector3((x0 + x1) * 0.5, 0.14, (z0 + z1) * 0.5), Vector3(23.4, 0.28, 17.4), wall)
	for px in [x0, x1]:
		for pz in [z0, z1]:
			_solid(body, Vector3(px, h * 0.5, pz), Vector3(0.55, h, 0.55), wall)
	_wall_x(body, x0, x1, z0, 0.0, h, t, wall, [[-1.2, 2.6, 0.0, 3.4]])
	_wall_x(body, x0, x1, z1, 0.0, h, t, wall, [[4.0, 7.2, 2.2, 3.5]])
	_wall_z(body, z0, z1, x0, 0.0, h, t, wall, [])
	_wall_z(body, z0, z1, x1, 0.0, h, t, wall, [[58.0, 61.5, 1.3, 2.6]])
	_slab(body, x0 + t, x1 - t, z0 + t, z1 - t, 0.16, 0.12, wall, [])
	_slab(body, x0 - 0.7, x1 + 0.7, z0 - 0.6, z1 + 0.6, h, 0.14, roof, [])
	_door(parent, Vector3(-1.2, 0.0, z0 - 0.2), 3.4, 3.3, door_mat, 0.0)
	_glass_pane(parent, Vector3(5.6, 2.85, z1), Vector3(3.1, 1.2, 0.02))
	_glass_pane(parent, Vector3(x1, 1.95, 59.75), Vector3(0.02, 1.2, 3.3))

func _checkpoint(parent: Node3D, wall: Material, door_mat: Material, plank: Material) -> void:
	var body := _body(parent, "Checkpoint")
	var x0 := 96.0
	var x1 := 101.0
	var z0 := 18.0
	var z1 := 23.0
	var h := 2.7
	_wall_x(body, x0, x1, z0, 0.0, h, 0.2, wall, [[97.4, 98.7, 0.9, 2.0]])
	_wall_x(body, x0, x1, z1, 0.0, h, 0.2, wall, [[97.2, 99.4, 0.0, 2.15]])
	_wall_z(body, z0, z1, x0, 0.0, h, 0.2, wall, [[19.4, 21.2, 0.95, 2.0]])
	_wall_z(body, z0, z1, x1, 0.0, h, 0.2, wall, [[19.6, 21.4, 0.95, 2.0]])
	_slab(body, x0 - 0.2, x1 + 0.2, z0 - 0.2, z1 + 0.2, h, 0.12, plank, [])
	_door(parent, Vector3(97.2, 0.0, z1 + 0.14), 1.15, 2.1, door_mat, 0.0)
	_glass_pane(parent, Vector3(98.05, 1.45, z0), Vector3(1.2, 1.0, 0.02))
	_glass_pane(parent, Vector3(x0, 1.47, 20.3), Vector3(0.02, 0.95, 1.7))
	_glass_pane(parent, Vector3(x1, 1.47, 20.5), Vector3(0.02, 0.95, 1.7))
	for i in 3:
		_solid(body, Vector3(94.2, 0.45, 20.2 + float(i) * 0.7), Vector3(0.55, 0.42, 0.9), wall)

func _pier(parent: Node3D, plank: Material, post: Material) -> void:
	var body := _body(parent, "Pier")
	_solid(body, Vector3(8.0, 0.55, 96.0), Vector3(2.6, 0.18, 42.0), plank)
	for i in 8:
		var z := 78.0 + float(i) * 5.0
		_solid(body, Vector3(6.9, -0.6, z), Vector3(0.18, 2.4, 0.18), post)
		_solid(body, Vector3(9.1, -0.6, z), Vector3(0.18, 2.4, 0.18), post)

func _roads(parent: Node3D, _mat: Material) -> void:
	var body := _body(parent, "Roads")
	var road := _library_pbr(
		"res://assets/library/textures/concrete/concrete_floor_01_diff_1k.png",
		"res://assets/library/textures/concrete/concrete_floor_01_arm_1k.png",
		0.0,
		3.5
	)
	_solid(body, Vector3(4.0, 0.09, 52.0), Vector3(4.2, 0.08, 16.0), road)
	_solid(body, Vector3(40.0, 0.09, 4.0), Vector3(22.0, 0.08, 4.0), road)
	_solid(body, Vector3(-40.0, 0.09, -6.0), Vector3(18.0, 0.08, 3.6), road)

func _library_pbr(diff_path: String, arm_path: String, metal: float, uv: float) -> Material:
	var mat := StandardMaterial3D.new()
	var diff := load(diff_path) as Texture2D
	var arm := load(arm_path) as Texture2D
	mat.albedo_texture = diff
	mat.uv1_scale = Vector3(uv, uv, 1.0)
	mat.roughness = 0.86
	mat.metallic = metal
	if arm:
		mat.ao_enabled = true
		mat.ao_texture = arm
		mat.ao_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_RED
		mat.roughness_texture = arm
		mat.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_GREEN
		if metal > 0.0:
			mat.metallic_texture = arm
			mat.metallic_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_BLUE
	return mat

func _natural(parent: Node3D, _mat: Material) -> void:
	var q := "medium"
	var settings := get_node_or_null("/root/Settings")
	if settings:
		q = str(settings.quality)
	var rock_n := 6
	var tree_n := 4
	if q == "low":
		rock_n = 3
		tree_n = 0
	elif q == "high":
		rock_n = 8
		tree_n = 6
	var rocks: Array[Transform3D] = []
	var small: Array[Transform3D] = []
	var faces: Array[Transform3D] = []
	var step := maxi(1, int(16.0 / float(rock_n)))
	for i in range(0, 16, step):
		var ang := TAU * float(i) / 16.0 + 0.4
		if absf(wrapf(ang - PI * 0.5, -PI, PI)) < 0.42:
			continue
		var r: float = shore_radius(ang) + 1.2
		var x := CENTER.x + cos(ang) * r
		var z := CENTER.y + sin(ang) * r
		var y := terrain_height(x, z) - 0.15
		var yaw := ang + float(i) * 0.2
		var s := 2.2 + float(i % 3) * 0.7
		rocks.append(Transform3D(Basis(Vector3.UP, yaw).scaled(Vector3(s, s * 0.85, s)), Vector3(x, y, z)))
		if i % 2 == 0:
			var s2 := 22.0 + float(i % 3) * 8.0
			var tall := 48.0 + float(i % 3) * 14.0
			small.append(Transform3D(Basis(Vector3.UP, yaw + 0.5).scaled(Vector3(s2, tall, s2)), Vector3(x + cos(ang) * 4.0, y - 0.2, z + sin(ang) * 4.0)))
	faces.append(Transform3D(Basis(Vector3.UP, 0.6).scaled(Vector3(2.4, 1.6, 2.4)), Vector3(CENTER.x + 96.0, 0.1, CENTER.y - 20.0)))
	_scatter(parent, "Boulders", "res://assets/library/props/boulder.gltf", rocks, 0.9, false)
	_scatter(parent, "Stones", "res://assets/library/props/rock09.gltf", small, 0.7, false)
	_scatter(parent, "Cliff", "res://assets/library/props/rockface.gltf", faces, 1.2, false)
	var hill := Transform3D(Basis(Vector3.UP, 0.8).scaled(Vector3(2.2, 1.35, 2.2)), Vector3(-86.0, terrain_height(-86.0, 22.0) - 0.4, 22.0))
	_scatter(parent, "Hillside", "res://assets/library/props/mountainside.gltf", [hill], 0.0, false)
	if tree_n == 0:
		return
	var spots: Array[Vector3] = [
		Vector3(-42.0, 0.0, 38.0),
		Vector3(-82.0, 0.0, -28.0),
		Vector3(72.0, 0.0, -36.0),
		Vector3(36.0, 0.0, 78.0),
		Vector3(-18.0, 0.0, -78.0),
		Vector3(88.0, 0.0, 36.0),
	]
	var quiver: Array[Transform3D] = []
	var pachira: Array[Transform3D] = []
	for i in mini(tree_n, spots.size()):
		var p: Vector3 = spots[i]
		p.y = terrain_height(p.x, p.z)
		var yaw := float(i) * 1.3
		var s := 2.3 + float(i % 3) * 0.35
		var xf := Transform3D(Basis(Vector3.UP, yaw).scaled(Vector3(s, s, s)), p)
		if i % 2 == 0:
			quiver.append(xf)
		else:
			pachira.append(xf)
	_scatter(parent, "QuiverTrees", "res://assets/library/props/quiver.gltf", quiver, 0.35, true)
	_scatter(parent, "PachiraTrees", "res://assets/library/props/pachira.gltf", pachira, 0.35, true)

func _scatter(parent: Node3D, node_name: String, scene_path: String, xforms: Array, collide: float, wind: bool) -> void:
	if xforms.is_empty() or not ResourceLoader.exists(scene_path):
		return
	var packed := load(scene_path) as PackedScene
	if packed == null:
		return
	var probe := packed.instantiate()
	var mesh := _first_mesh(probe)
	if mesh == null:
		probe.queue_free()
		return
	if wind:
		var leaf := "res://assets/library/textures/trees/quiver_tree_01_leaf_diff_1k.jpg" if node_name.begins_with("Quiver") else "res://assets/library/textures/trees/pachira_aquatica_01_leaves_diff_1k.jpg"
		var bark := "res://assets/library/textures/trees/quiver_tree_01_trunk_diff_1k.jpg" if node_name.begins_with("Quiver") else "res://assets/library/textures/trees/pachira_aquatica_01_bark_diff_1k.jpg"
		mesh = _sway_mesh(mesh, leaf, bark)
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = mesh
	mm.instance_count = xforms.size()
	for i in xforms.size():
		mm.set_instance_transform(i, xforms[i])
	var inst := MultiMeshInstance3D.new()
	inst.name = node_name
	inst.multimesh = mm
	inst.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF if wind else GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	parent.add_child(inst)
	if collide > 0.0:
		var body := StaticBody3D.new()
		body.name = node_name + "Hit"
		body.collision_layer = 1
		var aabb := mesh.get_aabb()
		var base_r := maxf(aabb.size.x, aabb.size.z) * 0.32
		for xf in xforms:
			var shape := CollisionShape3D.new()
			var sphere := SphereShape3D.new()
			sphere.radius = maxf(0.25, base_r * xf.basis.get_scale().x)
			shape.shape = sphere
			shape.position = xf.origin + Vector3(0.0, sphere.radius * 0.35, 0.0)
			body.add_child(shape)
		parent.add_child(body)
	probe.queue_free()

func _first_mesh(n: Node) -> Mesh:
	if n is MeshInstance3D and (n as MeshInstance3D).mesh:
		return (n as MeshInstance3D).mesh
	for c in n.get_children():
		var found := _first_mesh(c)
		if found:
			return found
	return null

func _sway_mesh(mesh: Mesh, leaf_path: String, bark_path: String) -> Mesh:
	var dup: Mesh = mesh.duplicate()
	var leaf := _wind_mat(leaf_path, 0.55, 0.72)
	if dup.get_surface_count() > 1:
		dup.surface_set_material(0, _wind_mat(bark_path, 0.08, 0.86))
		dup.surface_set_material(1, leaf)
	else:
		dup.surface_set_material(0, leaf)
	return dup

func _wind_mat(tex_path: String, flex: float, rough: float) -> ShaderMaterial:
	var mat := ShaderMaterial.new()
	mat.shader = preload("res://weather/shaders/wind_vegetation.gdshader")
	mat.set_shader_parameter("use_tex", true)
	mat.set_shader_parameter("albedo_tex", load(tex_path))
	mat.set_shader_parameter("flex", flex)
	mat.set_shader_parameter("roughness", rough)
	return mat

func _cover(parent: Node3D, bag: Material, crate: Material) -> void:
	var body := _body(parent, "Cover")
	for i in 4:
		_solid(body, Vector3(-56.5, 5.5, 16.5 + float(i) * 0.62), Vector3(0.55, 0.42, 0.5), bag)
	_solid(body, Vector3(52.0, 0.4, 6.0), Vector3(1.1, 0.7, 1.1), crate)
	_solid(body, Vector3(53.2, 0.35, 6.4), Vector3(0.8, 0.6, 0.8), crate)
	var plate := _library_pbr(
		"res://assets/library/textures/metal/blue_metal_plate_diff_1k.png",
		"res://assets/library/textures/metal/blue_metal_plate_arm_1k.png",
		1.0,
		1.4
	)
	_solid(body, Vector3(16.4, 0.7, 60.5), Vector3(1.3, 1.3, 2.4), plate)
	_solid(body, Vector3(16.2, 2.0, 60.2), Vector3(1.3, 1.3, 2.2), plate)
	var pole := _body(parent, "Lamp")
	_solid(pole, Vector3(90.0, 2.2, 24.0), Vector3(0.12, 4.4, 0.12), bag)
	var lamp := OmniLight3D.new()
	lamp.position = Vector3(90.0, 4.3, 24.0)
	lamp.light_color = Color(1.0, 0.86, 0.62)
	lamp.light_energy = 0.45
	lamp.omni_range = 10.0
	lamp.shadow_enabled = false
	pole.add_child(lamp)

func _spawn_markers() -> void:
	var a := Marker3D.new()
	a.name = "SpawnA"
	a.position = Vector3(1.6, 0.3, 25.2)
	a.add_to_group("spawn_a")
	add_child(a)
	var b := Marker3D.new()
	b.name = "SpawnB"
	b.position = Vector3(2.0, 0.45, -56.5)
	b.add_to_group("spawn_b")
	add_child(b)
