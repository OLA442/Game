extends SceneTree
## Headless check: one server and one client must share the host weather.
## PHOENIX_ROLE=server godot --headless --path project --script res://weather/net_probe.gd

func _init() -> void:
	var holder := Node.new()
	holder.name = "Probe"
	root.add_child(holder)
	var wx := root.get_node("MultiplayerWeather")
	var role := OS.get_environment("PHOENIX_ROLE")
	if role == "client":
		wx.weather_applied.connect(func(id: String) -> void:
			print("CLIENT_WEATHER ", id, " match ", wx.match_id, " seed ", wx.seed_value, " bolts ", wx.lightning_events.size())
			quit(0)
		)
		var client := ENetMultiplayerPeer.new()
		var err := client.create_client("127.0.0.1", 7777)
		if err != OK:
			push_error("client failed %s" % err)
			quit(1)
			return
		holder.multiplayer.multiplayer_peer = client
		return
	var server := ENetMultiplayerPeer.new()
	var serr := server.create_server(7777)
	if serr != OK:
		push_error("server failed %s" % serr)
		quit(1)
		return
	holder.multiplayer.multiplayer_peer = server
	wx.start_new_match()
	print("SERVER_WEATHER ", wx.profile_id, " match ", wx.match_id, " seed ", wx.seed_value, " bolts ", wx.lightning_events.size())
	create_timer(8.0).timeout.connect(func() -> void: quit(0))
