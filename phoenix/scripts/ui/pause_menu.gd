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
	var host := Button.new()
	host.text = "Host match (port 7777)"
	host.pressed.connect(_host)
	$Panel/VBox.add_child(host)
	var join := Button.new()
	join.text = "Join localhost"
	join.pressed.connect(_join)
	$Panel/VBox.add_child(join)
	var status := Label.new()
	status.name = "NetStatus"
	status.text = "Weather is chosen by the host, not by this menu."
	$Panel/VBox.add_child(status)

func _host() -> void:
	var net := get_node_or_null("/root/Net")
	if net:
		$Panel/VBox/NetStatus.text = net.host()

func _join() -> void:
	var net := get_node_or_null("/root/Net")
	if net:
		$Panel/VBox/NetStatus.text = net.join("127.0.0.1")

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
