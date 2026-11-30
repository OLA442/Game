extends Resource
class_name WeatherProfile
## One match atmosphere. Cosmetic values only. Gameplay rules stay on the server.

@export var profile_id := "sunset"
@export var sun_color := Color(1, 0.72, 0.42)
@export var sun_energy := 1.2
@export var sun_pitch_deg := -16.0
@export var sun_yaw_deg := -48.0
@export var ambient_color := Color(0.85, 0.62, 0.42)
@export var ambient_energy := 0.38
@export var fog_color := Color(0.78, 0.55, 0.38)
@export var fog_start := 28.0
@export var fog_end := 95.0
@export var sky_top := Color(0.28, 0.4, 0.68)
@export var sky_horizon := Color(0.95, 0.48, 0.22)
@export var sky_ground := Color(0.45, 0.28, 0.18)
@export var sky_energy := 1.0
@export var hdri_path := ""
@export var hdri_energy := 0.35
@export var hdri_horizon := 0.14
@export var wind_strength := 0.45
@export var wind_direction := Vector3(1, 0, 0.35)
@export var gust := 0.35
@export var wetness := 0.0
@export var rain := 0.0
@export var dust := 0.6
@export var debris := 0.45
@export var smoke := 0.55
@export var lightning := false
@export var exposure := 1.05
@export var thunder_db := -6.0
