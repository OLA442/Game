extends Node
## Autoload. Quality is low / medium / high.
## Low reduces cosmetic particles only. It does not change the match weather.

signal quality_changed(level: String)

var quality := "medium"

func stochastic_enabled() -> bool:
	return quality != "low"

func set_quality(level: String) -> void:
	quality = level
	var shadows := quality != "low"
	var env := get_tree().get_first_node_in_group("sun")
	if env is DirectionalLight3D:
		env.shadow_enabled = shadows
	quality_changed.emit(quality)