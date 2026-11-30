shader_type sky;

uniform sampler2D panorama : source_color, filter_linear_mipmap, hint_default_black;
uniform float energy : hint_range(0.0, 2.0) = 0.4;
uniform float horizon_cut : hint_range(0.0, 0.8) = 0.28;
uniform vec3 ground_color : source_color = vec3(0.16, 0.18, 0.2);
uniform vec3 horizon_color : source_color = vec3(0.95, 0.55, 0.32);

void sky() {
	vec3 d = normalize(EYEDIR);
	float u = atan(d.x, d.z) * 0.159154943 + 0.5;
	float v = asin(clamp(d.y, -1.0, 1.0)) * 0.318309886 + 0.5;
	vec3 tex = texture(panorama, vec2(u, v)).rgb;
	float above = smoothstep(-0.02, horizon_cut, d.y);
	vec3 sky = mix(horizon_color, tex, above);
	float luma = max(tex.r, max(tex.g, tex.b));
	float near_horizon = 1.0 - smoothstep(horizon_cut, horizon_cut + 0.22, d.y);
	float land = smoothstep(0.55, 0.16, luma) * near_horizon;
	sky = mix(sky, horizon_color, clamp(land, 0.0, 1.0));
	float below = 1.0 - smoothstep(-0.02, 0.04, d.y);
	sky = mix(sky, ground_color, below);
	COLOR = sky * energy;
}
