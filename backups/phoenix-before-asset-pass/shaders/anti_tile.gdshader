shader_type spatial;
render_mode cull_back, diffuse_burley, specular_schlick_ggx;

// Hash-blends a repeating photo so large walls and yards do not show a tile grid.
// Mesh UVs stay 1 unit = 1 metre. tile_scale is 1 / tileMeters.
uniform sampler2D albedo_tex : source_color, repeat_enable, filter_linear_mipmap;
uniform sampler2D normal_tex : repeat_enable, filter_linear_mipmap;
uniform sampler2D orm_tex : repeat_enable, filter_linear_mipmap;
uniform vec3 albedo_tint : source_color = vec3(1.0);
uniform float tile_scale = 1.0;
uniform float metallic_factor : hint_range(0.0, 1.0) = 1.0;
uniform float roughness_factor : hint_range(0.0, 1.0) = 1.0;
uniform float normal_scale : hint_range(0.0, 3.0) = 1.0;
uniform bool stochastic = true;

global uniform float weather_wetness;

vec2 pbr_hash(vec2 p) {
	vec3 p3 = fract(vec3(p.xyx) * 0.1031);
	p3 += dot(p3, p3.yzx + 33.33);
	return fract((p3.xx + p3.yz) * p3.zy);
}

vec4 pbr_sample(sampler2D samp, vec2 uv) {
	if (!stochastic) {
		return texture(samp, uv);
	}
	vec2 iuv = floor(uv);
	vec2 fuv = fract(uv);
	vec2 ofa = pbr_hash(iuv);
	vec2 ofb = pbr_hash(iuv + vec2(1.0, 0.0));
	vec2 ofc = pbr_hash(iuv + vec2(0.0, 1.0));
	vec2 ofd = pbr_hash(iuv + vec2(1.0, 1.0));
	vec2 b = smoothstep(0.35, 0.65, fuv);
	vec4 ca = texture(samp, uv + ofa);
	vec4 cb = texture(samp, uv + ofb);
	vec4 cc = texture(samp, uv + ofc);
	vec4 cd = texture(samp, uv + ofd);
	return mix(mix(ca, cb, b.x), mix(cc, cd, b.x), b.y);
}

vec3 pbr_sample_n(sampler2D samp, vec2 uv) {
	if (!stochastic) {
		return texture(samp, uv).rgb;
	}
	vec2 iuv = floor(uv);
	vec2 fuv = fract(uv);
	vec2 ofa = pbr_hash(iuv);
	vec2 ofb = pbr_hash(iuv + vec2(1.0, 0.0));
	vec2 ofc = pbr_hash(iuv + vec2(0.0, 1.0));
	vec2 ofd = pbr_hash(iuv + vec2(1.0, 1.0));
	vec2 b = smoothstep(0.35, 0.65, fuv);
	vec3 na = texture(samp, uv + ofa).rgb * 2.0 - 1.0;
	vec3 nb = texture(samp, uv + ofb).rgb * 2.0 - 1.0;
	vec3 nc = texture(samp, uv + ofc).rgb * 2.0 - 1.0;
	vec3 nd = texture(samp, uv + ofd).rgb * 2.0 - 1.0;
	vec3 n = normalize(mix(mix(na, nb, b.x), mix(nc, nd, b.x), b.y));
	return n * 0.5 + 0.5;
}

void fragment() {
	vec2 uv = UV * tile_scale;
	vec4 alb = pbr_sample(albedo_tex, uv);
	vec3 orm = pbr_sample(orm_tex, uv).rgb;
	ALBEDO = alb.rgb * albedo_tint * COLOR.rgb;
	ROUGHNESS = clamp(orm.g * roughness_factor, 0.04, 1.0);
	float wet = clamp(weather_wetness, 0.0, 1.0);
	ALBEDO = mix(ALBEDO, ALBEDO * vec3(0.62, 0.66, 0.68), wet * 0.7);
	ROUGHNESS = mix(ROUGHNESS, 0.36, wet * 0.55);
	METALLIC = clamp(orm.b * metallic_factor, 0.0, 1.0);
	AO = orm.r;
	NORMAL_MAP = pbr_sample_n(normal_tex, uv);
	NORMAL_MAP_DEPTH = normal_scale;
}
