shader_type spatial;
render_mode blend_mix, cull_disabled, depth_draw_always, diffuse_burley, specular_schlick_ggx;

global uniform float weather_wetness;

void fragment() {
	float wet = clamp(weather_wetness, 0.0, 1.0);
	ALBEDO = vec3(0.55, 0.68, 0.7);
	ALPHA = mix(0.22, 0.34, wet);
	ROUGHNESS = mix(0.08, 0.04, wet);
	METALLIC = 0.0;
	SPECULAR = 0.5;
}
