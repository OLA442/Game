shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx, depth_draw_opaque;

global uniform float weather_wetness;

uniform vec4 water_color : source_color = vec4(0.18, 0.22, 0.24, 0.72);

void fragment() {
	float wet = clamp(weather_wetness, 0.0, 1.0);
	float ripple = sin(TIME * 7.0 + UV.x * 42.0) * sin(TIME * 5.0 + UV.y * 36.0);
	ALBEDO = water_color.rgb * mix(0.4, 1.0, wet);
	ALPHA = water_color.a * wet;
	ROUGHNESS = mix(0.35, 0.05, wet);
	METALLIC = 0.0;
	SPECULAR = 0.8;
	NORMAL_MAP = vec3(0.5 + ripple * 0.08, 0.5 + ripple * 0.05, 1.0);
	NORMAL_MAP_DEPTH = 0.6;
}
