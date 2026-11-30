extends Node3D
## Real window pane. A hit removes the pane and drops a few glass shards.

var health := 18.0
var _broken := false

func _ready() -> void:
	add_to_group("glass")

func apply_damage(amount: float) -> void:
	if _broken:
		return
	health -= amount
	if health > 0.0:
		return
	_broken = true
	visible = false
	var body := get_node_or_null("GlassBody")
	if body is CollisionObject3D:
		(body as CollisionObject3D).collision_layer = 0
	_shards()

func _shards() -> void:
	var Debris := load("res://scripts/destruction/debris.gd")
	if Debris and Debris.has_method("spawn"):
		Debris.spawn(get_tree().current_scene, global_position, 6, Color(0.75, 0.85, 0.9), 0.4)
