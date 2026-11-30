extends Node
class_name MultiplayerWeatherManager
## Server picks sunset or thunderstorm once per match and replicates that choice.
## Clients simulate rain, wind, and smoke locally from the shared profile and seed.

signal weather_applied(id: String)
signal lightning_due(event: Dictionary)

const PROFILES := {
	"sunset": preload("res://weather/profiles/Weather_Sunset.tres"),
	"thunderstorm": preload("res://weather/profiles/Weather_Thunderstorm.tres"),
	"dawn": preload("res://weather/profiles/Weather_Dawn.tres"),
}

## Configurable for later tuning. Initial design is an even split.
var sunset_weight := 0.5
var thunderstorm_weight := 0.5

var profile_id := ""
var seed_value := 0
var match_id := 0
var match_start_unix_ms := 0
var lightning_events: Array = []

func _ready() -> void:
	multiplayer.peer_connected.connect(_on_peer)
	_probe_role()

func _probe_role() -> void:
	var role := OS.get_environment("PHOENIX_ROLE")
	if role == "":
		return
	if role == "client":
		weather_applied.connect(func(id: String) -> void:
			print("CLIENT_WEATHER ", id, " match ", match_id, " seed ", seed_value, " bolts ", lightning_events.size())
			get_tree().quit(0)
		)
		var client := ENetMultiplayerPeer.new()
		var err := client.create_client("127.0.0.1", 7777)
		if err != OK:
			push_error("client failed %s" % err)
			get_tree().quit(1)
			return
		multiplayer.multiplayer_peer = client
		return
	var server := ENetMultiplayerPeer.new()
	var serr := server.create_server(7777)
	if serr != OK:
		push_error("server failed %s" % serr)
		get_tree().quit(1)
		return
	multiplayer.multiplayer_peer = server
	start_new_match()
	print("SERVER_WEATHER ", profile_id, " match ", match_id, " seed ", seed_value, " bolts ", lightning_events.size())
	get_tree().create_timer(12.0).timeout.connect(func() -> void: get_tree().quit(0))

func profile() -> Resource:
	var res: Resource = PROFILES.get(profile_id, PROFILES["sunset"])
	return res

func ensure_match() -> void:
	if profile_id == "":
		start_new_match()
	else:
		weather_applied.emit(profile_id)

func start_new_match() -> void:
	if _client_only():
		push_warning("Clients cannot choose match weather.")
		return
	match_id += 1
	var rng := RandomNumberGenerator.new()
	seed_value = randi()
	if seed_value == 0:
		seed_value = 1
	rng.seed = seed_value
	var forced := OS.get_environment("PHOENIX_WEATHER")
	if forced != "" and PROFILES.has(forced):
		profile_id = forced
	else:
		var total := maxf(0.001, sunset_weight + thunderstorm_weight)
		profile_id = "sunset" if rng.randf() * total < sunset_weight else "thunderstorm"
	match_start_unix_ms = int(Time.get_unix_time_from_system() * 1000.0)
	lightning_events = _build_lightning(rng) if profile_id == "thunderstorm" else []
	_publish()

func is_authority() -> bool:
	return not _client_only()

func republish() -> void:
	if profile_id == "":
		start_new_match()
		return
	_publish()

func _client_only() -> bool:
	if multiplayer.multiplayer_peer == null:
		return false
	return not multiplayer.is_server()

func _publish() -> void:
	if multiplayer.multiplayer_peer == null:
		weather_applied.emit(profile_id)
		return
	receive_match_weather.rpc(profile_id, seed_value, match_id, match_start_unix_ms, lightning_events)

func _on_peer(id: int) -> void:
	if multiplayer.multiplayer_peer == null or not multiplayer.is_server():
		return
	if profile_id == "":
		start_new_match()
		return
	receive_match_weather.rpc_id(id, profile_id, seed_value, match_id, match_start_unix_ms, lightning_events)

@rpc("authority", "call_local", "reliable")
func receive_match_weather(id: String, wseed: int, mid: int, start_ms: int, events: Array) -> void:
	if id != "sunset" and id != "thunderstorm":
		return
	profile_id = id
	seed_value = wseed
	match_id = mid
	match_start_unix_ms = start_ms
	lightning_events = events
	weather_applied.emit(profile_id)

@rpc("any_peer", "reliable")
func request_weather_change(_id: String) -> void:
	# Ignored on purpose. Weather is not a client setting.
	pass

func elapsed_sec() -> float:
	if match_start_unix_ms <= 0:
		return 0.0
	return maxf(0.0, float(Time.get_unix_time_from_system() * 1000.0 - match_start_unix_ms) / 1000.0)

func _build_lightning(rng: RandomNumberGenerator) -> Array:
	var out: Array = []
	var t := rng.randf_range(4.0, 11.0)
	var i := 0
	while t < 600.0 and i < 48:
		var kind := "distant"
		var roll := rng.randf()
		if roll > 0.72:
			kind = "ground"
		elif roll > 0.4:
			kind = "cloud"
		var dist := rng.randf_range(18.0, 140.0) if kind == "distant" else rng.randf_range(8.0, 36.0)
		var ang := rng.randf() * TAU
		var ev := {
			"id": i,
			"t": t,
			"x": cos(ang) * minf(dist, 40.0),
			"y": 18.0 if kind != "ground" else 9.0,
			"z": sin(ang) * minf(dist, 40.0),
			"intensity": rng.randf_range(0.45, 1.0) if kind != "distant" else rng.randf_range(0.2, 0.5),
			"duration": rng.randf_range(0.05, 0.12),
			"flashes": rng.randi_range(1, 3),
			"kind": kind,
			"distance": dist,
		}
		out.append(ev)
		i += 1
		t += rng.randf_range(6.0, 18.0)
	return out
