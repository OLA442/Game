shader_type sky;

uniform sampler2D panorama : source_color, filter_linear_mipmap, hint_default_black;
uniform float energy : hint_range(0.0, 2.0) = 0.4;
uniform float horizon_cut : hint_range(0.0, 0.6) = 0.12;
uniform vec3 ground_color : source_color = vec3(0.16, 0.18, 0.2);

void sky() {
	vec3 d = normalize(EYEDIR);
	float u = atan(d.x, d.z) * 0.159154943 + 0.5;
	float v = asin(clamp(d.y, -1.0, 1.0)) * 0.318309886 + 0.5;
	vec3 tex = texture(panorama, vec2(u, v)).rgb;
	float above = smoothstep(-0.04, horizon_cut, d.y);
	COLOR = mix(ground_color, tex, above) * energy;
}
