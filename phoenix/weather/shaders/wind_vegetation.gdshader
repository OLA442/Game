shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

global uniform float weather_wind;
global uniform vec3 weather_wind_dir;

uniform vec4 albedo : source_color = vec4(0.22, 0.34, 0.16, 1.0);
uniform float flex : hint_range(0.0, 2.0) = 1.0;
uniform sampler2D albedo_tex : source_color, hint_default_white;
uniform bool use_tex = false;
uniform float roughness : hint_range(0.0, 1.0) = 0.78;

void vertex() {
	float h = clamp(VERTEX.y / 6.0, 0.0, 1.0);
	float bend = h * h * flex * max(weather_wind, 0.05);
	vec3 dir = weather_wind_dir;
	if (length(dir) < 0.001) {
		dir = vec3(1.0, 0.0, 0.2);
	}
	dir = normalize(dir);
	float gust = sin(TIME * 1.35 + VERTEX.x * 0.17) + sin(TIME * 2.4 + VERTEX.z * 0.21);
	gust += sin(TIME * 0.37) * 0.35;
	VERTEX.xz += dir.xz * gust * bend;
}

void fragment() {
	vec3 col = albedo.rgb;
	if (use_tex) {
		col *= texture(albedo_tex, UV).rgb;
	}
	ALBEDO = col;
	ROUGHNESS = roughness;
	METALLIC = 0.0;
}
