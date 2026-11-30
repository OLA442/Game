extends Node3D
## Playable test scene. World, player, two soldiers, pause, restart.

@onready var _enemies: Node3D = $Enemies
@onready var _player: CharacterBody3D = $Player
@onready var _nav: NavigationRegion3D = $Navigation

const EnemyScene := preload("res://scenes/enemies/enemy.tscn")

func _ready() -> void:
	_player.died.connect(_on_player_dead)
	_spawn_enemy(Vector3(8.5, 0.2, 18.5))
	_spawn_enemy(Vector3(-5.5, 0.2, 20.0))
	call_deferred("_bake_nav")
	var wx := get_node_or_null("/root/MultiplayerWeather")
	if wx and wx.has_method("ensure_match"):
		wx.ensure_match()

func _spawn_enemy(at: Vector3) -> void:
	var e := EnemyScene.instantiate()
	e.position = at
	_enemies.add_child(e)

func _on_player_dead() -> void:
	$HUD/Margin/VBox/Hint.text = "You are down. Open pause (Esc) and restart."

func _bake_nav() -> void:
	var mesh := NavigationMesh.new()
	mesh.agent_radius = 0.45
	mesh.agent_height = 1.7
	mesh.cell_size = 0.25
	mesh.cell_height = 0.25
	var source := NavigationMeshSourceGeometryData3D.new()
	NavigationServer3D.parse_source_geometry_data(mesh, source, $World)
	if has_node("Island/Walkable"):
		NavigationServer3D.parse_source_geometry_data(mesh, source, $Island/Walkable)
	NavigationServer3D.bake_from_source_geometry_data(mesh, source)
	_nav.navigation_mesh = mesh

func restart() -> void:
	var wx := get_node_or_null("/root/MultiplayerWeather")
	if wx and wx.has_method("start_new_match") and wx.is_authority():
		wx.start_new_match()
	get_tree().paused = false
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	get_tree().reload_current_scene()
