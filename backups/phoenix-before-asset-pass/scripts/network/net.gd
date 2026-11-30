extends Node
## LAN session. Offline play is unchanged until Host or Join is used.

var remote_root: Node3D
var _puppets: Dictionary = {}

func host(port: int = 7777) -> String:
	var peer := ENetMultiplayerPeer.new()
	var err := peer.create_server(port)
	if err != OK:
		return "Host failed (%s)" % err
	multiplayer.multiplayer_peer = peer
	multiplayer.peer_connected.connect(_on_peer)
	multiplayer.peer_disconnected.connect(_on_leave)
	var wx := get_node_or_null("/root/MultiplayerWeather")
	if wx and wx.has_method("republish"):
		wx.republish()
	_move_spawn("spawn_a")
	return "Hosting on %d" % port

func join(address: String, port: int = 7777) -> String:
	var peer := ENetMultiplayerPeer.new()
	var err := peer.create_client(address, port)
	if err != OK:
		return "Join failed (%s)" % err
	multiplayer.multiplayer_peer = peer
	_move_spawn("spawn_b")
	return "Joining %s" % address

func _move_spawn(group_name: String) -> void:
	var mark := get_tree().get_first_node_in_group(group_name) as Node3D
	var player := get_tree().get_first_node_in_group("player") as Node3D
	if mark and player:
		player.global_position = mark.global_position

func online() -> bool:
	return multiplayer.multiplayer_peer != null

func show_remote(id: int, pos: Vector3, yaw: float) -> void:
	var node := _puppets.get(id) as Node3D
	if node == null:
		node = _make_puppet(id)
		_puppets[id] = node
	node.global_position = pos
	node.rotation.y = yaw

func _on_peer(id: int) -> void:
	_make_puppet(id)

func _on_leave(id: int) -> void:
	var node: Node = _puppets.get(id)
	if node:
		node.queue_free()
	_puppets.erase(id)

func _make_puppet(id: int) -> Node3D:
	var body := CharacterBody3D.new()
	body.name = "Remote_%d" % id
	body.set_meta("peer_id", id)
	body.collision_layer = 2
	body.collision_mask = 1
	var shape := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.34
	cap.height = 1.7
	shape.shape = cap
	shape.position.y = 0.9
	body.add_child(shape)
	var packed := load("res://assets/characters/xbot.glb") as PackedScene
	if packed:
		body.add_child(packed.instantiate())
	body.set_script(load("res://scripts/network/remote_player.gd"))
	var host := get_tree().current_scene
	host.add_child(body)
	return body
