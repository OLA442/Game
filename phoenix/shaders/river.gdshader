shader_type spatial;
render_mode cull_back, diffuse_burley, specular_schlick_ggx;

// One finite water sheet. World position drives the flow, so the mesh
// itself does not scroll. Cheap enough for GL Compatibility on Adreno-class GPUs.
global uniform float weather_wetness;
global uniform float weather_wind;
global uniform vec3 weather_wind_dir;
global uniform float weather_flash;

uniform vec3 shallow_color : source_color = vec3(0.42, 0.46, 0.32);
uniform vec3 deep_color : source_color = vec3(0.04, 0.12, 0.16);
uniform vec3 sun_tint : source_color = vec3(1.0, 0.62, 0.28);
uniform float sun_weight : hint_range(0.0, 1.0) = 0.55;
uniform float wave_scale : hint_range(0.2, 2.5) = 1.0;

float coast_radius(vec2 p) {
	float ang = atan(p.y, p.x);
	return 82.0 + sin(ang * 2.0) * 7.0 + sin(ang * 5.0 + 1.2) * 3.5;
}

void fragment() {
	vec3 world = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vec2 from_isle = world.xz - vec2(1.0, 2.0);
	float radial = length(from_isle);
	float coast = coast_radius(from_isle);
	vec2 wind = weather_wind_dir.xz;
	if (length(wind) < 0.001) {
		wind = vec2(1.0, 0.2);
	}
	wind = normalize(wind);
	vec2 flow = wind * (0.35 + weather_wind * 0.25);
	vec2 p = world.xz * 0.045;
	float t = TIME * wave_scale;
	float w1 = sin(dot(p, vec2(1.6, 0.45)) + t * 0.85 + dot(flow, p) * 2.0);
	float w2 = sin(dot(p * 1.7, vec2(-0.4, 1.3)) - t * 0.55);
	float w3 = sin(dot(p * 3.4, vec2(0.8, -0.6)) + t * 1.3);
	float rain = weather_wetness * sin(TIME * 7.0 + p.x * 14.0) * sin(TIME * 6.2 + p.y * 13.0);
	float h = (w1 * 0.55 + w2 * 0.35 + w3 * 0.12 + rain * 0.4) * wave_scale;
	float shore = smoothstep(10.0, 0.4, abs(radial - coast));
	float depth = smoothstep(coast - 2.0, coast + 48.0, radial);
	vec3 col = mix(shallow_color, deep_color, depth);
	col *= mix(vec3(0.72), sun_tint, sun_weight);
	col = mix(col, vec3(0.78, 0.82, 0.78), shore * 0.72);
	col += vec3(0.55, 0.68, 0.78) * clamp(weather_flash, 0.0, 1.5) * 0.55;
	col += vec3(0.15, 0.18, 0.16) * rain * weather_wetness;
	ALBEDO = col;
	ROUGHNESS = mix(0.22, 0.08, clamp(weather_flash, 0.0, 1.0));
	if (weather_wetness > 0.4) {
		ROUGHNESS = mix(ROUGHNESS, 0.16, 0.5);
	}
	METALLIC = 0.0;
	SPECULAR = 0.5;
	NORMAL = normalize(NORMAL + vec3(dFdx(h), 0.0, dFdy(h)) * 3.0);
}
