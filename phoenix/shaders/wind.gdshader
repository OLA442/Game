shader_type spatial;
render_mode cull_disabled, diffuse_burley, specular_schlick_ggx;

uniform sampler2D albedo_tex : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D normal_tex : hint_normal, filter_linear_mipmap, repeat_enable;
uniform vec4 albedo_tint : source_color = vec4(1.0);
uniform float wind_amp = 0.4;
uniform float alpha_cutoff : hint_range(0.0, 1.0) = 0.0;
uniform float ripple = 0.0;
uniform float ground = 0.0;
uniform bool use_tex = true;
uniform float roughness_value : hint_range(0.0, 1.0) = 0.8;
uniform float metallic_value : hint_range(0.0, 1.0) = 0.0;

global uniform float weather_wind;
global uniform vec3 weather_wind_dir;

void vertex() {
	if (ripple > 0.001) {
		VERTEX.y += sin(TIME * 2.2 + VERTEX.x * 1.7 + VERTEX.z * 1.4) * ripple;
	} else if (ground > 0.001) {
		float gust = sin(TIME * 1.2 + VERTEX.x * 0.45) + sin(TIME * 2.1 + VERTEX.z * 0.5);
		VERTEX.x += gust * wind_amp;
		VERTEX.z += gust * 0.45 * wind_amp;
	} else {
		float h = clamp(VERTEX.y / 6.5, 0.0, 1.0);
		float flex = h * h;
		float bend = wind_amp * max(weather_wind, 0.05);
		float gust = sin(TIME * 1.35 + VERTEX.x * 0.17 + VERTEX.z * 0.05) + sin(TIME * 2.55 + VERTEX.z * 0.21);
		gust += sin(TIME * 0.33) * 0.4;
		vec3 dir = length(weather_wind_dir) > 0.001 ? normalize(weather_wind_dir) : vec3(1.0, 0.0, 0.2);
		VERTEX.x += (gust * bend * flex + dir.x * bend * flex) * 0.5;
		VERTEX.z += (gust * 0.62 * bend * flex + dir.z * bend * flex) * 0.5;
	}
}

void fragment() {
	vec4 alb = albedo_tint;
	if (use_tex) {
		alb *= texture(albedo_tex, UV);
	}
	ALBEDO = alb.rgb;
	ALPHA = alb.a;
	if (alpha_cutoff > 0.001) {
		ALPHA_SCISSOR_THRESHOLD = alpha_cutoff;
	}
	ROUGHNESS = roughness_value;
	METALLIC = metallic_value;
	if (use_tex && ripple < 0.001) {
		NORMAL_MAP = texture(normal_tex, UV).rgb;
	}
	if (ripple > 0.001) {
		ROUGHNESS = 0.06;
		METALLIC = 0.04;
		float w = sin(TIME * 2.0 + UV.x * 28.0) * 0.08;
		NORMAL_MAP = vec3(0.5 + w, 0.5, 1.0);
	}
}
