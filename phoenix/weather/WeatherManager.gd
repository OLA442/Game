extends Node3D
class_name WeatherManager
## Applies the server-selected profile to the existing map. Does not duplicate the level.

const VEG_SHADER := preload("res://weather/shaders/wind_vegetation.gdshader")
const HDRI_SKY := preload("res://weather/shaders/hdri_sky.gdshader")
const PUDDLE_SHADER := preload("res://weather/shaders/puddle.gdshader")
const WET_SHADER := preload("res://weather/shaders/wet_surface.gdshader")
const RAIN_WAV := "res://weather/audio/rain.wav"
const WIND_WAV := "res://weather/audio/wind.wav"
const THUNDER := [
	"res://weather/audio/thunder_a.wav",
	"res://weather/audio/thunder_b.wav",
	"res://weather/audio/thunder_c.wav",
]

const HOUSES: Array = [
	[-21.2, 8.3, -8.4, 20.4],
	[-20.6, -6.4, -9.0, -0.6],
	[-3.2, -3.2, 16.4, 17.2],
	[18.15, -5.4, 25.55, 14.2],
	[5.6, 22.15, 22.3, 28.15],
	[24.7, 19.1, 32.55, 28.05],
	[-5.15, -22.15, 7.7, -10.55],
	[10.4, -22.4, 22.2, -12.2],
]

var _profile: Resource
var _rain: GPUParticles3D
var _splash: GPUParticles3D
var _dust: GPUParticles3D
var _debris: GPUParticles3D
var _smoke: GPUParticles3D
var _flash: DirectionalLight3D
var _bolt: OmniLight3D
var _rain_audio: AudioStreamPlayer
var _wind_audio: AudioStreamPlayer
var _played: Dictionary = {}
var _gust := 1.0
var _gust_target := 1.0

func _ready() -> void:
	_build_effects()
	_build_puddles()
	_build_trees()
	_build_equipment()
	_build_roof_blockers()
	var wx := get_node_or_null("/root/MultiplayerWeather")
	if wx:
		wx.weather_applied.connect(_on_weather)
		if wx.profile_id != "":
			_on_weather(wx.profile_id)
	var settings := get_node_or_null("/root/Settings")
	if settings and settings.has_signal("quality_changed"):
		settings.quality_changed.connect(func(_level): _apply_amounts())

func _on_weather(id: String) -> void:
	var wx := get_node("/root/MultiplayerWeather")
	_profile = wx.profile()
	_played.clear()
	_apply_sky()
	_apply_amounts()
	var hud := get_tree().get_first_node_in_group("hud")
	if hud and hud.has_method("set_weather_label"):
		hud.set_weather_label("Weather: %s  match %d" % [id, wx.match_id])

func _process(delta: float) -> void:
	if _profile == null:
		return
	_gust_target = 1.0 + sin(Time.get_ticks_msec() * 0.00037) * _profile.gust
	if int(Time.get_ticks_msec() / 1600) % 5 == 0:
		_gust_target += _profile.gust * 0.8
	_gust = lerpf(_gust, _gust_target, 1.0 - exp(-0.6 * delta))
	var wind: Vector3 = _profile.wind_direction.normalized() * _profile.wind_strength * _gust
	RenderingServer.global_shader_parameter_set("weather_wetness", _profile.wetness)
	RenderingServer.global_shader_parameter_set("weather_wind", wind.length())
	RenderingServer.global_shader_parameter_set("weather_wind_dir", wind)
	_slant(wind)
	_follow_player()
	_lightning()
	_push_paper(wind)

func _apply_sky() -> void:
	var sun := get_tree().get_first_node_in_group("sun") as DirectionalLight3D
	if sun:
		sun.light_color = _profile.sun_color
		sun.light_energy = _profile.sun_energy
		sun.rotation_degrees = Vector3(_profile.sun_pitch_deg, _profile.sun_yaw_deg, 0.0)
		var settings := get_node_or_null("/root/Settings")
		var q := "medium"
		if settings:
			q = settings.quality
		sun.shadow_enabled = q != "low"
	var env_node := get_parent().get_node_or_null("WorldEnvironment") as WorldEnvironment
	if env_node == null or env_node.environment == null:
		return
	var env := env_node.environment
	var sky := Sky.new()
	var hdri_path := str(_profile.get("hdri_path"))
	var hdri: Texture2D = null
	if hdri_path != "" and ResourceLoader.exists(hdri_path):
		hdri = load(hdri_path) as Texture2D
	if hdri:
		var mat := ShaderMaterial.new()
		mat.shader = HDRI_SKY
		mat.set_shader_parameter("panorama", hdri)
		mat.set_shader_parameter("energy", float(_profile.get("hdri_energy")))
		mat.set_shader_parameter("horizon_cut", float(_profile.get("hdri_horizon")))
		mat.set_shader_parameter("ground_color", Vector3(_profile.sky_ground.r, _profile.sky_ground.g, _profile.sky_ground.b))
		mat.set_shader_parameter("horizon_color", Vector3(_profile.sky_horizon.r, _profile.sky_horizon.g, _profile.sky_horizon.b))
		sky.sky_material = mat
	else:
		var mat := ProceduralSkyMaterial.new()
		mat.sky_top_color = _profile.sky_top
		mat.sky_horizon_color = _profile.sky_horizon
		mat.ground_horizon_color = _profile.sky_ground
		mat.ground_bottom_color = _profile.sky_ground.darkened(0.4)
		mat.sun_angle_max = 28.0
		mat.energy_multiplier = _profile.sky_energy
		sky.sky_material = mat
	env.sky = sky
	env.background_mode = Environment.BG_SKY
	env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env.ambient_light_color = _profile.ambient_color
	env.ambient_light_energy = _profile.ambient_energy
	env.fog_enabled = true
	env.fog_light_color = _profile.fog_color
	env.fog_mode = Environment.FOG_MODE_DEPTH
	env.fog_depth_begin = _profile.fog_start
	env.fog_depth_end = _profile.fog_end
	env.tonemap_exposure = _profile.exposure
	env.volumetric_fog_enabled = false
	if _flash:
		_flash.light_energy = 0.0

func _quality_scale() -> float:
	var settings := get_node_or_null("/root/Settings")
	var q := "medium"
	if settings:
		q = settings.quality
	if q == "low":
		return 0.35
	if q == "high":
		return 1.35
	return 0.75

func _apply_amounts() -> void:
	if _profile == null:
		return
	var s := _quality_scale()
	_set_particles(_rain, int(900.0 * _profile.rain * s), _profile.rain > 0.05)
	_set_particles(_splash, int(140.0 * _profile.rain * s), _profile.rain > 0.05)
	_set_particles(_dust, int(180.0 * _profile.dust * s), _profile.dust > 0.05)
	_set_particles(_debris, int(40.0 * _profile.debris * s), _profile.debris > 0.05)
	_set_particles(_smoke, int(28.0 * _profile.smoke * s), _profile.smoke > 0.05)
	if _smoke and _smoke.process_material is ParticleProcessMaterial:
		var sm := _smoke.process_material as ParticleProcessMaterial
		sm.color = Color(0.62, 0.42, 0.28, 0.32) if _profile.profile_id == "sunset" else Color(0.22, 0.24, 0.28, 0.4)
	if _rain_audio:
		_rain_audio.volume_db = -6.0 if _profile.rain > 0.05 else -80.0
		if _profile.rain > 0.05 and not _rain_audio.playing:
			_rain_audio.play()
		if _profile.rain <= 0.05:
			_rain_audio.stop()
	if _wind_audio:
		_wind_audio.volume_db = linear_to_db(clampf(_profile.wind_strength * 0.35, 0.05, 1.0))
		if not _wind_audio.playing:
			_wind_audio.play()

func _set_particles(p: GPUParticles3D, amount: int, on: bool) -> void:
	if p == null:
		return
	p.emitting = on and amount > 0
	p.amount = maxi(1, amount)

func _follow_player() -> void:
	var player := get_tree().get_first_node_in_group("player") as Node3D
	if player == null:
		return
	var at := player.global_position
	if _rain:
		_rain.global_position = at + Vector3(0, 14, 0)
	if _splash:
		_splash.global_position = at + Vector3(0, 0.12, 0)
	if _dust:
		_dust.global_position = at + Vector3(0, 0.4, 0)
	if _debris:
		_debris.global_position = at + Vector3(0, 2.2, 0)

func _slant(wind: Vector3) -> void:
	if _rain and _rain.process_material is ParticleProcessMaterial:
		var pm := _rain.process_material as ParticleProcessMaterial
		pm.direction = Vector3(wind.x * 0.35, -1.0, wind.z * 0.35)
		pm.spread = 12.0 + _profile.gust * 8.0
	if _smoke and _smoke.process_material is ParticleProcessMaterial:
		var sm := _smoke.process_material as ParticleProcessMaterial
		sm.direction = Vector3(wind.x, 0.6, wind.z).normalized()
	if _dust and _dust.process_material is ParticleProcessMaterial:
		var dm := _dust.process_material as ParticleProcessMaterial
		dm.direction = Vector3(wind.x, 0.05, wind.z)

func _lightning() -> void:
	if _profile == null or not _profile.lightning or _flash == null:
		return
	var wx := get_node("/root/MultiplayerWeather")
	var now: float = wx.elapsed_sec()
	for ev in wx.lightning_events:
		var id: int = int(ev["id"])
		if _played.has(id):
			continue
		if float(ev["t"]) > now:
			continue
		_played[id] = true
		_strike(ev)

func _strike(ev: Dictionary) -> void:
	var flashes: int = int(ev["flashes"])
	var intensity: float = float(ev["intensity"])
	var gap: float = float(ev["duration"])
	for i in flashes:
		var delay := i * (gap + 0.07)
		get_tree().create_timer(delay).timeout.connect(func():
			if _flash:
				_flash.light_energy = minf(1.35, 0.85 * intensity)
				var tw := create_tween()
				tw.tween_property(_flash, "light_energy", 0.0, 0.1 + gap * 0.5)
			if _bolt:
				_bolt.global_position = Vector3(float(ev["x"]), float(ev["y"]), float(ev["z"]))
				_bolt.light_energy = minf(8.0, 4.0 * intensity)
				_bolt.omni_range = 18.0 if String(ev["kind"]) == "distant" else 36.0
				var tw2 := create_tween()
				tw2.tween_property(_bolt, "light_energy", 0.0, 0.14 + gap)
		)
	var dist: float = float(ev["distance"])
	var thunder_delay := dist / 343.0
	get_tree().create_timer(thunder_delay).timeout.connect(func(): _play_thunder(ev, dist))

func _play_thunder(ev: Dictionary, dist: float) -> void:
	var player := AudioStreamPlayer3D.new()
	player.stream = load(THUNDER[int(ev["id"]) % THUNDER.size()])
	player.unit_size = 12.0
	player.max_distance = 180.0
	player.volume_db = _profile.thunder_db - clampf(dist * 0.08, 0.0, 18.0)
	player.position = Vector3(float(ev["x"]), 8.0, float(ev["z"]))
	add_child(player)
	player.finished.connect(player.queue_free)
	player.play()

func _push_paper(wind: Vector3) -> void:
	for node in get_tree().get_nodes_in_group("wind_paper"):
		if node is RigidBody3D:
			var body := node as RigidBody3D
			body.apply_central_force(wind * 1.6 + Vector3(0, 0.4, 0))

func _build_effects() -> void:
	_rain = _particles("Rain", Color(0.75, 0.78, 0.82), Vector2(0.015, 0.42), 900, 1.1, 16.0)
	_splash = _particles("Splash", Color(0.8, 0.84, 0.88, 0.55), Vector2(0.16, 0.03), 80, 0.28, 0.6)
	_dust = _particles("Dust", Color(0.72, 0.58, 0.4, 0.45), Vector2(0.35, 0.35), 120, 3.5, 1.2)
	_debris = _particles("Debris", Color(0.85, 0.82, 0.74, 0.9), Vector2(0.18, 0.12), 24, 4.5, 2.4)
	_smoke = _particles("Smoke", Color(0.35, 0.34, 0.32, 0.35), Vector2(1.4, 1.4), 20, 5.0, 1.4)
	_smoke.position = Vector3(8.2, 1.3, 19.6)
	_flash = DirectionalLight3D.new()
	_flash.name = "Lightning"
	_flash.light_color = Color(0.75, 0.82, 1.0)
	_flash.light_energy = 0.0
	_flash.shadow_enabled = false
	_flash.rotation_degrees = Vector3(-70, 20, 0)
	add_child(_flash)
	_bolt = OmniLight3D.new()
	_bolt.name = "LightningBolt"
	_bolt.light_color = Color(0.78, 0.86, 1.0)
	_bolt.light_energy = 0.0
	_bolt.omni_range = 28.0
	_bolt.shadow_enabled = false
	add_child(_bolt)
	_rain_audio = _loop("RainAudio", RAIN_WAV, -80.0)
	_wind_audio = _loop("WindAudio", WIND_WAV, -16.0)

func _particles(node_name: String, color: Color, size: Vector2, amount: int, life: float, speed: float) -> GPUParticles3D:
	var p := GPUParticles3D.new()
	p.name = node_name
	p.amount = amount
	p.lifetime = life
	p.visibility_aabb = AABB(Vector3(-30, -20, -30), Vector3(60, 40, 60))
	var pm := ParticleProcessMaterial.new()
	pm.direction = Vector3(0.2, -1, 0.1)
	pm.spread = 18.0
	pm.initial_velocity_min = speed * 0.8
	pm.initial_velocity_max = speed
	pm.gravity = Vector3(0, -9.0 if node_name == "Rain" else -0.4, 0)
	pm.scale_min = 0.6
	pm.scale_max = 1.2
	pm.color = color
	if node_name == "Rain":
		pm.collision_mode = ParticleProcessMaterial.COLLISION_HIDE_ON_CONTACT
	p.process_material = pm
	var mesh := QuadMesh.new()
	mesh.size = size
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	mesh.material = mat
	p.draw_pass_1 = mesh
	p.emitting = false
	p.local_coords = node_name != "Rain" and node_name != "Splash"
	add_child(p)
	return p

func _loop(node_name: String, path: String, db: float) -> AudioStreamPlayer:
	var player := AudioStreamPlayer.new()
	player.name = node_name
	var stream := load(path)
	if stream:
		var copy: AudioStream = stream.duplicate()
		if copy is AudioStreamWAV:
			(copy as AudioStreamWAV).loop_mode = AudioStreamWAV.LOOP_FORWARD
		player.stream = copy
	player.volume_db = db
	player.bus = "Master"
	add_child(player)
	return player

func _build_roof_blockers() -> void:
	var ground := GPUParticlesCollisionBox3D.new()
	ground.name = "GroundRainBlock"
	ground.size = Vector3(160, 0.5, 160)
	ground.position = Vector3(2, 0.02, 2)
	add_child(ground)
	for box in HOUSES:
		var x0: float = minf(float(box[0]), float(box[2]))
		var z0: float = minf(float(box[1]), float(box[3]))
		var x1: float = maxf(float(box[0]), float(box[2]))
		var z1: float = maxf(float(box[1]), float(box[3]))
		var col := GPUParticlesCollisionBox3D.new()
		col.size = Vector3(x1 - x0, 4.5, z1 - z0)
		col.position = Vector3((x0 + x1) * 0.5, 4.2, (z0 + z1) * 0.5)
		add_child(col)

func _build_puddles() -> void:
	var spots: Array = [
		[3.4, 24.6, 1.15],
		[-6.2, 22.4, 0.9],
		[11.2, 16.8, 1.3],
		[6.4, -7.2, 1.2],
		[0.6, 28.6, 1.4],
		[2.8, 18.2, 1.1],
	]
	var mat := ShaderMaterial.new()
	mat.shader = PUDDLE_SHADER
	for spot in spots:
		var mesh := CylinderMesh.new()
		mesh.top_radius = float(spot[2])
		mesh.bottom_radius = float(spot[2]) * 0.72
		mesh.height = 0.04
		mesh.material = mat
		var inst := MeshInstance3D.new()
		inst.mesh = mesh
		inst.position = Vector3(float(spot[0]), 0.05, float(spot[1]))
		inst.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		add_child(inst)

func _build_trees() -> void:
	var settings := get_node_or_null("/root/Settings")
	var q := "medium"
	if settings:
		q = str(settings.quality)
	if q == "low":
		return
	var spots: Array = [
		[-36.5, 6.0],
		[-12.0, 36.5],
		[27.0, 37.5],
		[40.0, 20.0],
		[16.0, -34.0],
		[-2.0, -35.0],
	]
	if q == "high":
		spots.append_array([[6.0, 38.0], [14.0, 44.0]])
	var quiver: Array[Transform3D] = []
	var pachira: Array[Transform3D] = []
	for i in spots.size():
		var spot: Array = spots[i]
		var s := 2.6 + float(i % 3) * 0.45
		var xf := Transform3D(Basis(Vector3.UP, float(i) * 0.9).scaled(Vector3(s, s, s)), Vector3(float(spot[0]), 0.0, float(spot[1])))
		if i % 2 == 0:
			quiver.append(xf)
		else:
			pachira.append(xf)
	_plant("CompoundQuiver", "res://assets/library/props/quiver.gltf", quiver, "res://assets/library/textures/trees/quiver_tree_01_leaf_diff_1k.jpg", "res://assets/library/textures/trees/quiver_tree_01_trunk_diff_1k.jpg")
	_plant("CompoundPachira", "res://assets/library/props/pachira.gltf", pachira, "res://assets/library/textures/trees/pachira_aquatica_01_leaves_diff_1k.jpg", "res://assets/library/textures/trees/pachira_aquatica_01_bark_diff_1k.jpg")

func _plant(node_name: String, scene_path: String, xforms: Array, leaf_path: String, bark_path: String) -> void:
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
	var dup: Mesh = mesh.duplicate()
	var leaf := _tree_mat(leaf_path, 0.7, 0.7)
	if dup.get_surface_count() > 1:
		dup.surface_set_material(0, _tree_mat(bark_path, 0.08, 0.86))
		dup.surface_set_material(1, leaf)
	else:
		dup.surface_set_material(0, leaf)
	var mm := MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.mesh = dup
	mm.instance_count = xforms.size()
	for i in xforms.size():
		mm.set_instance_transform(i, xforms[i])
	var inst := MultiMeshInstance3D.new()
	inst.name = node_name
	inst.multimesh = mm
	inst.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(inst)
	probe.queue_free()

func _first_mesh(n: Node) -> Mesh:
	if n is MeshInstance3D and (n as MeshInstance3D).mesh:
		return (n as MeshInstance3D).mesh
	for c in n.get_children():
		var found := _first_mesh(c)
		if found:
			return found
	return null

func _tree_mat(tex_path: String, flex: float, rough: float) -> ShaderMaterial:
	var mat := ShaderMaterial.new()
	mat.shader = VEG_SHADER
	mat.set_shader_parameter("use_tex", true)
	mat.set_shader_parameter("albedo_tex", load(tex_path))
	mat.set_shader_parameter("flex", flex)
	mat.set_shader_parameter("roughness", rough)
	return mat

func _build_equipment() -> void:
	var camp := Node3D.new()
	camp.name = "FieldCamp"
	camp.position = Vector3(20.5, 0.0, 36.0)
	var cloth := ShaderMaterial.new()
	cloth.shader = VEG_SHADER
	cloth.set_shader_parameter("albedo", Color(0.42, 0.4, 0.32))
	cloth.set_shader_parameter("flex", 0.35)
	var canvas := BoxMesh.new()
	canvas.size = Vector3(3.2, 0.08, 2.4)
	canvas.material = cloth
	var tent := MeshInstance3D.new()
	tent.mesh = canvas
	tent.position = Vector3(0, 1.7, 0)
	tent.rotation_degrees.z = -8.0
	camp.add_child(tent)
	var pole := CylinderMesh.new()
	pole.top_radius = 0.05
	pole.bottom_radius = 0.05
	pole.height = 1.8
	var pmesh := MeshInstance3D.new()
	pmesh.mesh = pole
	pmesh.position = Vector3(-1.4, 0.9, 0)
	camp.add_child(pmesh)
	var flag_mat := ShaderMaterial.new()
	flag_mat.shader = VEG_SHADER
	flag_mat.set_shader_parameter("albedo", Color(0.35, 0.38, 0.28))
	flag_mat.set_shader_parameter("flex", 1.4)
	var flag_mesh := QuadMesh.new()
	flag_mesh.size = Vector2(1.1, 0.55)
	flag_mesh.material = flag_mat
	var flag := MeshInstance3D.new()
	flag.mesh = flag_mesh
	flag.position = Vector3(0.4, 3.3, 0)
	camp.add_child(flag)
	var mast := CylinderMesh.new()
	mast.top_radius = 0.04
	mast.bottom_radius = 0.05
	mast.height = 3.4
	var mast_i := MeshInstance3D.new()
	mast_i.mesh = mast
	mast_i.position = Vector3(-0.2, 1.7, 0)
	camp.add_child(mast_i)
	var bag_mat := ShaderMaterial.new()
	bag_mat.shader = WET_SHADER
	bag_mat.set_shader_parameter("albedo", Color(0.55, 0.5, 0.38))
	for i in 4:
		var bag := BoxMesh.new()
		bag.size = Vector3(0.55, 0.28, 0.32)
		bag.material = bag_mat
		var inst := MeshInstance3D.new()
		inst.mesh = bag
		inst.position = Vector3(-2.2 + i * 0.58, 0.16, 1.4)
		camp.add_child(inst)
	var lamp := OmniLight3D.new()
	lamp.light_color = Color(1.0, 0.86, 0.62)
	lamp.light_energy = 0.6
	lamp.omni_range = 8.0
	lamp.position = Vector3(1.2, 2.4, 0.4)
	lamp.shadow_enabled = false
	camp.add_child(lamp)
	add_child(camp)
	_paper(Vector3(2.2, 1.1, 23.4))
	_paper(Vector3(9.4, 1.2, 20.2))

func _paper(at: Vector3) -> void:
	var body := RigidBody3D.new()
	body.mass = 0.05
	body.collision_layer = 8
	body.collision_mask = 1
	body.position = at
	body.add_to_group("wind_paper")
	var shape := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(0.22, 0.01, 0.16)
	shape.shape = box
	body.add_child(shape)
	var mesh := MeshInstance3D.new()
	var q := QuadMesh.new()
	q.size = Vector2(0.22, 0.16)
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(0.82, 0.78, 0.68)
	mat.roughness = 0.8
	q.material = mat
	mesh.mesh = q
	body.add_child(mesh)
	add_child(body)
