extends CanvasLayer

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	visible = false
	add_to_group("pause_layer")
	$Panel/VBox/Resume.pressed.connect(_resume)
	$Panel/VBox/Restart.pressed.connect(_restart)
	$Panel/VBox/Low.pressed.connect(func(): _quality("low"))
	$Panel/VBox/Medium.pressed.connect(func(): _quality("medium"))
	$Panel/VBox/High.pressed.connect(func(): _quality("high"))

func _resume() -> void:
	get_tree().paused = false
	visible = false
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func _restart() -> void:
	var main := get_tree().current_scene
	if main and main.has_method("restart"):
		main.restart()

func _quality(level: String) -> void:
	var settings := get_node_or_null("/root/Settings")
	if settings:
		settings.set_quality(level)
	$Panel/VBox/Quality.text = "Quality: %s (anti-tile restarts with the scene)" % level
