extends Node3D
## Attach to a Vehicle_* root (Vehicle_Sedan_01, Vehicle_SUV_01, …).
## Children must include Vehicle_Normal, Vehicle_Damaged, Vehicle_Destroyed.
##
## HP 100:
##   100–70  Normal
##    70–40  Damaged
##    40–1   Heavily damaged (Damaged mesh)
##     0     Destroyed  → exploded signal, switch to Destroyed mesh

@export var max_health := 100.0
@export var health := 100.0

var _normal: Node3D
var _damaged: Node3D
var _destroyed: Node3D

signal exploded
signal state_changed(state: String)

func _ready() -> void:
	_normal = get_node_or_null("Vehicle_Normal")
	_damaged = get_node_or_null("Vehicle_Damaged")
	_destroyed = get_node_or_null("Vehicle_Destroyed")
	_apply_state()

func apply_damage(amount: float) -> void:
	if health <= 0.0:
		return
	health = maxf(0.0, health - amount)
	_apply_state()
	if health <= 0.0:
		exploded.emit()

func _apply_state() -> void:
	var state := "normal"
	if health <= 0.0:
		state = "destroyed"
	elif health < 70.0:
		state = "damaged"
	_set_visible(_normal, state == "normal")
	_set_visible(_damaged, state == "damaged")
	_set_visible(_destroyed, state == "destroyed")
	state_changed.emit(state)

func _set_visible(n: Node3D, on: bool) -> void:
	if n:
		n.visible = on
