shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;

// Equipment and props. The compound itself wets through anti_tile.gdshader
// so the original ground and wall photos stay assigned.
global uniform float weather_wetness;

uniform vec4 albedo : source_color = vec4(0.45, 0.42, 0.36, 1.0);
uniform float roughness : hint_range(0.0, 1.0) = 0.82;

void fragment() {
	float wet = clamp(weather_wetness, 0.0, 1.0);
	ALBEDO = mix(albedo.rgb, albedo.rgb * vec3(0.62, 0.66, 0.68), wet * 0.7);
	ROUGHNESS = mix(roughness, 0.38, wet * 0.55);
	METALLIC = 0.0;
	SPECULAR = mix(0.4, 0.75, wet);
}
