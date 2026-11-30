shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

global uniform float weather_wetness;
global uniform float weather_wind;
global uniform vec3 weather_wind_dir;
global uniform float weather_flash;

uniform vec3 sun_tint : source_color = vec3(1.0, 0.62, 0.32);
uniform float storm : hint_range(0.0, 1.0) = 0.0;
uniform vec2 island_center = vec2(1.0, 7.0);
uniform float detail : hint_range(0.0, 1.0) = 1.0;

float shore_radius(float ang) {
	return 112.0
		+ 16.0 * sin(ang * 2.0)
		+ 9.0 * sin(ang * 3.0 + 0.7)
		+ 5.0 * cos(ang * 5.0 + 1.4);
}

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void vertex() {
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vec2 xz = w.xz - island_center;
	float d = length(xz);
	float ang = atan(xz.y, xz.x);
	float shore = shore_radius(ang);
	float off = d - shore;
	float wind = clamp(weather_wind, 0.05, 3.0);
	float amp = mix(0.28, 0.95, storm) * mix(0.7, 1.0, detail) * (0.75 + wind * 0.2);
	if (off > -2.0) {
		float k = smoothstep(-2.0, 22.0, off);
		VERTEX.y += sin(w.x * 0.045 + TIME * 0.72) * amp * k;
		VERTEX.y += sin(w.z * 0.07 - TIME * 0.9) * amp * 0.55 * k;
		VERTEX.y += sin((w.x * 0.16 - w.z * 0.11) + TIME * 1.35) * amp * 0.22 * k;
	}
}

void fragment() {
	vec3 wpos = (INV_VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vec2 xz = wpos.xz - island_center;
	float d = length(xz);
	float ang = atan(xz.y, xz.x);
	float shore = shore_radius(ang);
	float off = d - shore;
	vec2 radial = d > 0.1 ? xz / d : vec2(1.0, 0.0);
	vec2 tangent = vec2(-radial.y, radial.x);
	vec2 wind = weather_wind_dir.xz;
	vec2 flow = normalize(tangent + wind * 0.35 + vec2(0.0001));
	float speed = mix(0.35, 0.85, storm) * (0.7 + weather_wind);
	vec2 uv1 = wpos.xz * 0.045 + flow * TIME * speed;
	vec2 uv2 = wpos.xz * 0.09 + vec2(flow.y, -flow.x) * TIME * speed * 0.63;
	float n1 = sin(uv1.x * 18.0) * sin(uv1.y * 14.0);
	float n2 = sin(uv2.x * 27.0 + 1.7) * sin(uv2.y * 21.0);
	vec3 n = normalize(vec3(n1 * 0.35, 1.0, n2 * 0.28));
	NORMAL = mix(NORMAL, (VIEW_MATRIX * vec4(n, 0.0)).xyz, 0.65);
	float depth_k = smoothstep(-1.0, 22.0, off);
	vec3 shallow_c = mix(vec3(0.16, 0.42, 0.55), vec3(0.1, 0.22, 0.28), storm);
	vec3 deep_c = mix(vec3(0.03, 0.13, 0.22), vec3(0.02, 0.05, 0.08), storm);
	vec3 col = mix(shallow_c, deep_c, depth_k);
	col = mix(col, col * sun_tint, (1.0 - storm) * 0.55);
	float foam = smoothstep(7.0, 0.2, abs(off)) * smoothstep(-4.0, 1.0, off);
	foam *= 0.55 + 0.45 * sin(TIME * 2.4 + hash(floor(wpos.xz * 0.4)) * 6.0);
	float crest = smoothstep(0.25, 0.85, sin(wpos.x * 0.045 + TIME * 0.72)) * smoothstep(6.0, 28.0, off);
	foam = max(foam, crest * 0.55);
	float rain = weather_wetness * (0.5 + 0.5 * sin(TIME * 9.0 + wpos.x * 1.7) * sin(TIME * 7.0 + wpos.z * 1.3));
	ALBEDO = mix(col, vec3(0.75, 0.8, 0.78), clamp(foam, 0.0, 0.72));
	ALBEDO = mix(ALBEDO, ALBEDO * vec3(0.85, 0.9, 0.92), rain * 0.15);
	float horizon = smoothstep(700.0, 2600.0, d);
	vec3 horizon_c = mix(vec3(0.95, 0.55, 0.32), vec3(0.34, 0.36, 0.4), storm);
	ALBEDO = mix(ALBEDO, horizon_c, horizon);
	ALBEDO += vec3(0.62, 0.68, 0.78) * weather_flash * 0.45;
	ROUGHNESS = mix(0.22, 0.08, storm * 0.5);
	ROUGHNESS = mix(ROUGHNESS, 0.12, weather_flash);
	ROUGHNESS = mix(ROUGHNESS, 0.45, foam);
	METALLIC = 0.0;
	SPECULAR = mix(0.45, 0.7, storm);
	AO = 1.0;
}
