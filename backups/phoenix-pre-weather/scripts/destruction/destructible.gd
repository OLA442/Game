extends Node3D
## Fence section, crate, barrel, barricade, sign or light pole.
## Intact / Damaged / Fallen children are swapped. Collision follows the visible state.

@export var max_health := 40.0
@export var health := 40.0
@export var heavy := false

signal destroyed

func apply_damage(amount: float) -> void:
	if health <= 0.0:
		return
	health = maxf(0.0, health - amount)
	_apply()
	if health <= 0.0:
		destroyed.emit()

func apply_impact(force: float) -> void:
	var need := 80.0 if heavy else 28.0
	if force >= need:
		apply_damage(health)

func _ready() -> void:
	add_to_group("damageable")
	_apply()

func _apply() -> void:
	var ratio := health / maxf(max_health, 0.001)
	for child in get_children():
		var n := String(child.name)
		var show := false
		if ratio > 0.6:
			show = n.ends_with("Intact") or n.ends_with("Normal")
		elif ratio > 0.0:
			show = n.ends_with("Damaged") or n.ends_with("Broken")
		else:
			show = n.ends_with("Fallen") or n.ends_with("Destroyed") or n.ends_with("Debris")
		if child is Node3D:
			(child as Node3D).visible = show
		var solid := ratio > 0.0 and (n.ends_with("Intact") or n.ends_with("Normal"))
		_set_solid(child, solid)

func _set_solid(n: Node, on: bool) -> void:
	if n is CollisionShape3D:
		(n as CollisionShape3D).disabled = not on
	elif n is PhysicsBody3D:
		(n as PhysicsBody3D).collision_layer = 1 if on else 0
	for child in n.get_children():
		_set_solid(child, on)
