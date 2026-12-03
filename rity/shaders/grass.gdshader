shader_type spatial;
render_mode cull_disabled, skip_vertex_transform;
#include "res://shaders/heightmap.gdshaderinc"

uniform float radius = 24.0;
varying float tip;
varying vec3 gcol;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void vertex() {
	vec3 ip = MODEL_MATRIX[3].xyz;
	float size = radius * 2.0;
	vec2 rel = mod(ip.xz - player_pos.xz + radius, size) - radius;
	vec2 w = player_pos.xz + rel;
	float d = length(rel);
	int c = class_at(w);
	float dens = 0.0;
	gcol = vec3(0.09, 0.2, 0.03);
	if (c == 0) { dens = 1.0; }
	else if (c == 8) { dens = 0.9; gcol = vec3(0.17, 0.21, 0.05); }
	else if (c == 3) { dens = 0.6; }
	else if (c == 4) { dens = 0.3; }
	else if (c == 1) { dens = 0.35; gcol = vec3(0.10, 0.20, 0.04); }
	else if (c == 2) { dens = 0.15; }
	float hs = hash(ip.xz);
	float hh = height_at(w);
	float s = step(hs, dens) * smoothstep(radius, radius * 0.55, d);
	s *= smoothstep(0.8, 1.6, hh) * (1.0 - smoothstep(2500.0, 2750.0, hh));
	float ang = hs * 6.2831;
	mat2 r = mat2(vec2(cos(ang), sin(ang)), vec2(-sin(ang), cos(ang)));
	vec3 v = VERTEX;
	v.xz = r * v.xz;
	v *= s * (0.6 + 0.8 * fract(hs * 13.7));
	float wind = sin(TIME * 2.1 + w.x * 0.25 + w.y * 0.17) * 0.12 + sin(TIME * 3.7 + w.x * 0.6) * 0.04;
	v.x += wind * UV.y * s;
	tip = UV.y;
	gcol *= 0.8 + 0.4 * hash(ip.zx);
	vec3 world = vec3(w.x, hh, w.y) + v;
	VERTEX = (VIEW_MATRIX * vec4(world, 1.0)).xyz;
	NORMAL = normalize((VIEW_MATRIX * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
}

void fragment() {
	ALBEDO = gcol * mix(0.55, 1.15, tip);
	ROUGHNESS = 0.85;
	SPECULAR = 0.15;
	BACKLIGHT = vec3(0.15, 0.2, 0.05);
}
