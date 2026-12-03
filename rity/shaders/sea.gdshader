shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, specular_schlick_ggx;
#include "res://shaders/heightmap.gdshaderinc"

uniform sampler2D wave_normal : hint_normal, repeat_enable, filter_linear_mipmap;
uniform sampler2D noise_tex : repeat_enable, filter_linear_mipmap;
varying vec3 wpos;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float ground = height_at(wpos.xz);
	float depth = wpos.y - ground;
	float t = TIME;
	vec3 na = texture(wave_normal, wpos.xz / 47.0 + vec2(t * 0.011, t * 0.007)).rgb;
	vec3 nb = texture(wave_normal, wpos.xz / 11.0 - vec2(t * 0.019, -t * 0.013)).rgb;
	float dist = length(VERTEX);
	NORMAL_MAP = normalize(mix(na, nb, 0.5));
	NORMAL_MAP_DEPTH = mix(0.35, 1.0, clamp(1.0 - dist / 1500.0, 0.0, 1.0));
	vec3 deep = vec3(0.006, 0.035, 0.06);
	vec3 shallow = vec3(0.03, 0.16, 0.15);
	vec3 col = mix(shallow, deep, smoothstep(0.0, 14.0, depth));
	float n = texture(noise_tex, wpos.xz / 7.0 + vec2(t * 0.02, 0.0)).r;
	float foam = smoothstep(1.4, 0.0, depth) * smoothstep(0.35, 0.75, 0.5 + 0.5 * sin(depth * 5.0 - t * 1.7 + n * 6.0));
	foam = max(foam, smoothstep(0.35, 0.0, depth));
	ALBEDO = mix(col, vec3(0.75, 0.8, 0.8), foam * 0.8);
	ROUGHNESS = mix(0.04, 0.6, foam);
	SPECULAR = 0.6;
	ALPHA = clamp(mix(0.55, 0.97, smoothstep(0.0, 5.0, depth)) * smoothstep(-0.1, 0.25, depth) + foam * 0.3, 0.0, 1.0);
}
