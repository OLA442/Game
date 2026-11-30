extends CharacterBody3D

var health := 100.0

func take_damage(amount: float, _from: Vector3 = Vector3.ZERO) -> void:
	health -= amount
	var id := int(get_meta("peer_id", 0))
	if id > 0 and multiplayer.multiplayer_peer != null:
		net_hurt.rpc_id(id, amount)
	if health <= 0.0:
		visible = false
		collision_layer = 0

@rpc("any_peer", "reliable")
func net_hurt(amount: float) -> void:
	var player := get_tree().get_first_node_in_group("player")
	if player and player.has_method("take_damage"):
		player.take_damage(amount, global_position)
