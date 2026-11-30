extends CharacterBody3D
## Patrol, look, chase, shoot. NavigationAgent when a region exists, else waypoints.

signal died

@export var max_health := 80.0
var health := 80.0

const WALK := 1.5
const RUN := 3.0

var _dead := false
var _state := "patrol"
var _waypoints: Array[Vector3] = [
	Vector3(1.6, 0.0, 24.0),
	Vector3(10.0, 0.0, 20.5),
	Vector3(-4.0, 0.0, 22.0),
	Vector3(6.0, 0.0, 16.5),
]
var _wp := 0
var _see := 0.0
var _lost := 0.0
var _shoot := 0.0
var _yaw := 0.0

@onready var _agent: NavigationAgent3D = $Agent
@onready var _weapon: Node = $Weapon
@onready var _model: Node3D = $Model

func _ready() -> void:
	health = max_health
	add_to_group("enemy")
	_weapon.player_controlled = false
	_agent.path_desired_distance = 0.6
	_agent.target_desired_distance = 0.8
	_agent.avoidance_enabled = true
	_agent.radius = 0.4
	_yaw = rotation.y

func _physics_process(delta: float) -> void:
	if _dead:
		return
	var player := get_tree().get_first_node_in_group("player")
	var sees := false
	if player:
		sees = _can_see(player)
	if sees:
		_see = 2.0
		_state = "engage"
		_lost = 0.0
	else:
		_see = maxf(0.0, _see - delta)
		if _state == "engage":
			_lost += delta
			_state = "search"
			if _lost > 5.0:
				_state = "patrol"
	var goal := _waypoints[_wp]
	if player and (_state == "engage" or _state == "search"):
		goal = player.global_position
		if _state == "engage" and global_position.distance_to(player.global_position) < 14.0:
			goal = global_position + (global_position - player.global_position).normalized() * 2.0
	_agent.target_position = goal
	var dir := Vector3.ZERO
	if not _agent.is_navigation_finished():
		var next := _agent.get_next_path_position()
		dir = next - global_position
		dir.y = 0
	if dir.length() < 0.15:
		dir = goal - global_position
		dir.y = 0
	if _state == "patrol" and global_position.distance_to(_waypoints[_wp]) < 1.3:
		_wp = (_wp + 1) % _waypoints.size()
	var speed := RUN if _state == "engage" else WALK
	if _state == "engage" and player and global_position.distance_to(player.global_position) < 8.0:
		speed = 0.4
	if dir.length() > 0.2:
		dir = dir.normalized()
		velocity.x = dir.x * speed
		velocity.z = dir.z * speed
		_yaw = lerp_angle(_yaw, atan2(dir.x, -dir.z), 1.0 - exp(-6.0 * delta))
	else:
		velocity.x = move_toward(velocity.x, 0.0, 8.0 * delta)
		velocity.z = move_toward(velocity.z, 0.0, 8.0 * delta)
	if player and _state == "engage":
		var look: Vector3 = player.global_position - global_position
		_yaw = lerp_angle(_yaw, atan2(look.x, -look.z), 1.0 - exp(-8.0 * delta))
		_shoot -= delta
		if _shoot <= 0.0 and sees:
			_shoot = 0.55
			var aim: Vector3 = (player.global_position + Vector3(0, 1.2, 0)) - (global_position + Vector3(0, 1.45, 0))
			_weapon.forced_dir = aim
			_weapon.try_fire()
	rotation.y = _yaw
	if not is_on_floor():
		velocity.y -= 16.0 * delta
	else:
		velocity.y = -1.0
	move_and_slide()

func _can_see(player: Node3D) -> bool:
	if global_position.distance_to(player.global_position) > 28.0:
		return false
	var origin := global_position + Vector3(0, 1.5, 0)
	var to := player.global_position + Vector3(0, 1.2, 0)
	var q := PhysicsRayQueryParameters3D.create(origin, to)
	q.exclude = [get_rid()]
	var hit := get_world_3d().direct_space_state.intersect_ray(q)
	if hit.is_empty():
		return true
	var n := hit.collider as Node
	while n:
		if n == player or n.is_in_group("player"):
			return true
		n = n.get_parent()
	return false

func take_damage(amount: float, _from: Vector3 = Vector3.ZERO) -> void:
	if _dead:
		return
	health -= amount
	_state = "engage"
	_see = 3.0
	if health <= 0.0:
		_dead = true
		died.emit()
		collision_layer = 0
		velocity = Vector3.ZERO
		_model.rotate_x(1.2)
