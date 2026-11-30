extends Node3D
## Attach to any imported door/gate whose origin is the hinge.
## Preserves the GLB rest pose (hinge yaw) and rotates around local Y.

@export var open_angle := 1.5708
@export var speed := 4.0
@export var start_open := false

var _open := false
var _blend := 0.0
var _closed: Transform3D

func _ready() -> void:
	_closed = transform
	_open = start_open
	_blend = 1.0 if _open else 0.0
	_apply(_blend)

func interact() -> void:
	_open = not _open

func _process(delta: float) -> void:
	var goal := 1.0 if _open else 0.0
	_blend = move_toward(_blend, goal, speed * delta)
	_apply(_blend)

func _apply(t: float) -> void:
	transform = _closed
	rotate_object_local(Vector3.UP, open_angle * t)
