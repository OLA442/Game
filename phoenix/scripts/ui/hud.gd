extends CanvasLayer

@onready var _hp: Label = $Margin/VBox/Health
@onready var _ammo: Label = $Margin/VBox/Ammo
@onready var _hint: Label = $Margin/VBox/Hint
@onready var _cross: ColorRect = $Cross

@onready var _weather: Label = $Margin/VBox/Weather

func _ready() -> void:
	var player := get_tree().get_first_node_in_group("player")
	if player and not player.health_changed.is_connected(_on_health):
		player.health_changed.connect(_on_health)
		_on_health(player.health, player.max_health)
		player.died.connect(func(): _hint.text = "Down. Open pause (Esc) and restart.")
	var weapon := player.get_node_or_null("Weapon") if player else null
	if weapon and weapon.has_signal("ammo_changed") and not weapon.ammo_changed.is_connected(_on_ammo):
		weapon.ammo_changed.connect(_on_ammo)
		_on_ammo(weapon.mag, weapon.reserve)

func set_weather_label(text: String) -> void:
	if _weather:
		_weather.text = text

func _on_health(current: float, maximum: float) -> void:
	_hp.text = "HP %d / %d" % [int(current), int(maximum)]

func _on_ammo(mag: int, reserve: int) -> void:
	_ammo.text = "AMMO %d / %d" % [mag, reserve]

func _process(_delta: float) -> void:
	var player := get_tree().get_first_node_in_group("player")
	if player and player._aiming:
		_cross.color = Color(1, 0.85, 0.4, 0.9)
	else:
		_cross.color = Color(1, 1, 1, 0.75)
