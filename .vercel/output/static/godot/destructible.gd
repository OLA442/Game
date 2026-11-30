extends Node3D
## Attach to a fence section, crate, barrel, barricade, sign or light pole.
## Looks for Intact / Damaged / Fallen|Broken|Destroyed|Debris children.
## Fallen geometry is real (lying down) — the object does not disappear.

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
	var need := 80.0 if heavy else 25.0
	if force >= need:
		apply_damage(health)

func _ready() -> void:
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
