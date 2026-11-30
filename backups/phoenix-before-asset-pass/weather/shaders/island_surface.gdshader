shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;

global uniform float weather_wetness;

uniform sampler2D albedo_tex : source_color, repeat_enable, filter_linear_mipmap;
uniform sampler2D normal_tex : repeat_enable, filter_linear_mipmap;
uniform sampler2D orm_tex : repeat_enable, filter_linear_mipmap;
uniform vec3 albedo_tint : source_color = vec3(1.0);
uniform float tile_scale = 0.5;
uniform float roughness_factor : hint_range(0.4, 1.6) = 1.0;
uniform float normal_scale : hint_range(0.0, 2.0) = 1.0;
uniform float albedo_gain : hint_range(0.5, 3.0) = 1.0;
uniform float metallic_bias : hint_range(0.0, 1.0) = 0.0;
uniform float detail : hint_range(0.0, 1.0) = 1.0;

varying vec3 wpos;
varying vec3 wnormal;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	wnormal = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

vec3 blend_w(vec3 n) {
	vec3 b = pow(abs(n), vec3(5.0));
	return b / max(b.x + b.y + b.z, 0.001);
}

vec3 tri_color(sampler2D samp, vec3 p, vec3 n, float scale) {
	vec3 b = blend_w(n);
	vec3 x = texture(samp, p.zy * scale).rgb;
	vec3 y = texture(samp, p.xz * scale).rgb;
	vec3 z = texture(samp, p.xy * scale).rgb;
	return x * b.x + y * b.y + z * b.z;
}

vec3 unpack_normal(vec2 uv) {
	return texture(normal_tex, uv).xyz * 2.0 - 1.0;
}

vec3 tri_normal(vec3 p, vec3 n, float scale) {
	vec3 b = blend_w(n);
	vec3 tx = unpack_normal(p.zy * scale);
	vec3 ty = unpack_normal(p.xz * scale);
	vec3 tz = unpack_normal(p.xy * scale);
	tx = vec3(tx.xy + n.zy, abs(tx.z));
	ty = vec3(ty.xy + n.xz, abs(ty.z));
	tz = vec3(tz.xy + n.xy, abs(tz.z));
	return normalize(tx.zyx * b.x + ty.xzy * b.y + tz.xyz * b.z);
}

void fragment() {
	vec3 ngeom = normalize(wnormal);
	float scale = tile_scale;
	vec3 alb = tri_color(albedo_tex, wpos, ngeom, scale);
	vec3 orm = tri_color(orm_tex, wpos, ngeom, scale);
	if (detail > 0.5) {
		float macro = tri_color(albedo_tex, wpos + vec3(13.0, 1.0, 7.0), ngeom, scale * 0.17).r;
		alb *= mix(0.94, 1.05, macro);
	}
	float wall = 1.0 - smoothstep(0.45, 0.85, abs(ngeom.y));
	float grime = smoothstep(0.85, 0.02, wpos.y) * wall;
	float streak = smoothstep(0.82, 0.98, sin(wpos.x * 1.7 + wpos.z * 1.3)) * smoothstep(0.4, 3.4, wpos.y) * wall;
	alb *= albedo_gain * albedo_tint;
	alb *= mix(1.0, clamp(orm.r, 0.45, 1.0), 0.45);
	alb *= 1.0 - grime * 0.12;
	alb = mix(alb, alb * vec3(0.78, 0.76, 0.7), streak * 0.28);
	float wet = clamp(weather_wetness, 0.0, 1.0);
	float metal = clamp(orm.b + metallic_bias, 0.0, 1.0);
	ALBEDO = mix(alb, alb * vec3(0.72, 0.76, 0.78), wet * (1.0 - metal) * 0.7);
	float rough = clamp(orm.g * roughness_factor, 0.18, 1.0);
	rough = mix(rough, min(rough + 0.06, 1.0), grime);
	ROUGHNESS = mix(rough, clamp(rough * 0.72, 0.28, 0.62), wet * (1.0 - metal * 0.35));
	METALLIC = metal;
	SPECULAR = mix(0.5, 0.62, wet * 0.25);
	AO = clamp(orm.r, 0.4, 1.0);
	vec3 nworld = tri_normal(wpos, ngeom, scale);
	nworld = normalize(mix(ngeom, nworld, clamp(normal_scale, 0.0, 1.6)));
	NORMAL = normalize((VIEW_MATRIX * vec4(nworld, 0.0)).xyz);
}
