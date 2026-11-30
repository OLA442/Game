shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;

// Equipment and props. The compound itself wets through anti_tile.gdshader
// so the original ground and wall photos stay assigned.
global uniform float weather_wetness;

uniform vec4 albedo : source_color = vec4(0.45, 0.42, 0.36, 1.0);
uniform float roughness : hint_range(0.0, 1.0) = 0.82;

void fragment() {
	float wet = clamp(weather_wetness, 0.0, 1.0);
	ALBEDO = mix(albedo.rgb, albedo.rgb * vec3(0.55, 0.58, 0.62), wet);
	ROUGHNESS = mix(roughness, 0.16, wet);
	METALLIC = 0.0;
	SPECULAR = mix(0.4, 0.75, wet);
}
