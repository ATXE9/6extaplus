shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_disabled;

uniform sampler2D wave_normal : hint_normal, repeat_enable, filter_linear_mipmap;

void vertex() {
	vec4 v = MODELVIEW_MATRIX * vec4(VERTEX, 1.0);
	float d = length(v.xyz);
	v.xyz -= normalize(v.xyz) * min(0.2 + d * 0.004, d * 0.5);
	POSITION = PROJECTION_MATRIX * v;
}

void fragment() {
	vec2 uv = vec2(UV.x * 2.0, UV.y / 6.0);
	vec3 na = texture(wave_normal, uv - vec2(0.0, TIME * 0.35)).rgb;
	vec3 nb = texture(wave_normal, uv * 1.7 - vec2(0.3, TIME * 0.55)).rgb;
	NORMAL_MAP = normalize(mix(na, nb, 0.5));
	float edge = smoothstep(0.0, 0.18, UV.x) * smoothstep(1.0, 0.82, UV.x);
	ALBEDO = mix(vec3(0.20, 0.22, 0.18), vec3(0.03, 0.15, 0.13), edge);
	ROUGHNESS = 0.08;
	SPECULAR = 0.5;
	ALPHA = mix(0.55, 0.9, edge);
}
