shader_type spatial;
render_mode cull_back;
#include "res://shaders/heightmap.gdshaderinc"

uniform sampler2D noise_tex : repeat_enable, filter_linear_mipmap;
uniform sampler2D detail_normal : hint_normal, repeat_enable, filter_linear_mipmap;

varying vec3 wpos;
varying vec3 wnorm;

void vertex() {
	vec2 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xz;
	float hh;
	if (dot(UV2, UV2) > 0.0) {
		// Bir üst LOD halkasıyla dikişsiz birleşme
		hh = 0.5 * (height_at(w - UV2) + height_at(w + UV2));
	} else {
		hh = height_at(w);
	}
	VERTEX.y = hh;
	float e = max(UV.x, map_info.z * 0.5);
	float hl = height_at(w - vec2(e, 0.0));
	float hr = height_at(w + vec2(e, 0.0));
	float hu = height_at(w - vec2(0.0, e));
	float hd = height_at(w + vec2(0.0, e));
	NORMAL = normalize(vec3(hl - hr, 2.0 * e, hu - hd));
	TANGENT = normalize(cross(NORMAL, vec3(0.0, 0.0, 1.0)));
	BINORMAL = normalize(cross(TANGENT, NORMAL));
	wpos = vec3(w.x, hh, w.y);
	wnorm = NORMAL;
}

vec3 class_color(int c, vec3 p, float n1, float n2, float n3, float fade, inout float rough) {
	if (c == 1) { // orman (uzaktan yaprak örtüsü)
		return mix(vec3(0.045, 0.11, 0.035), vec3(0.08, 0.16, 0.05), n2) * (0.8 + 0.4 * n3);
	} else if (c == 2) { // çay bahçesi: eş yükselti eğrisi boyunca sıralar
		float rows = fract(p.y / 1.35 + n2 * 0.7 + p.x * 0.004);
		float bush = smoothstep(0.0, 0.22, rows) * smoothstep(1.0, 0.7, rows);
		float aa = clamp(fwidth(p.y / 1.35) * 2.5, 0.0, 1.0);
		bush = mix(bush, 0.78, max(aa, 1.0 - fade));
		vec3 leaf = mix(vec3(0.06, 0.18, 0.02), vec3(0.11, 0.25, 0.03), n3);
		return mix(vec3(0.09, 0.07, 0.04), leaf, bush);
	} else if (c == 3) { // fındık / tarla
		return mix(vec3(0.13, 0.22, 0.05), vec3(0.22, 0.27, 0.08), n2);
	} else if (c == 4) { // yerleşim
		return mix(vec3(0.13, 0.125, 0.115), vec3(0.08, 0.17, 0.04), smoothstep(0.3, 0.7, n2)) * (0.85 + 0.3 * n3);
	} else if (c == 5) { // kaya
		return mix(vec3(0.22, 0.21, 0.20), vec3(0.34, 0.32, 0.30), n3) * (0.85 + 0.3 * n2);
	} else if (c == 6) { // göl / dere
		rough = 0.15;
		return vec3(0.03, 0.08, 0.09);
	} else if (c == 7) { // kumsal / çakıl
		return mix(vec3(0.33, 0.31, 0.28), vec3(0.42, 0.40, 0.36), n3);
	} else if (c == 8) { // yayla çayırı
		return mix(vec3(0.13, 0.19, 0.04), vec3(0.22, 0.23, 0.07), n2) * (0.85 + 0.3 * n3);
	} else if (c == 9) { // sanayi
		return vec3(0.25, 0.25, 0.26);
	} else if (c == 10) { // buzul / kar
		return vec3(0.85, 0.88, 0.92);
	}
	// çayır
	return mix(vec3(0.07, 0.17, 0.025), vec3(0.15, 0.24, 0.04), n2) * (0.85 + 0.3 * n3);
}

void fragment() {
	vec3 p = wpos;
	float dist = length(VERTEX);
	float fade = clamp(1.0 - dist / 350.0, 0.0, 1.0);
	float n1 = texture(noise_tex, p.xz / 211.0).r;
	float n2 = texture(noise_tex, p.xz / 37.0).g;
	float n3 = mix(0.5, texture(noise_tex, p.xz / 4.3).b, fade);
	float rough = 0.92;

	// Sınıflar arasında yumuşak geçiş (4 komşu hücre)
	vec2 jitter = (vec2(n2, texture(noise_tex, p.zx / 29.0).r) - 0.5) * 22.0;
	vec2 f = (p.xz + jitter + map_info.xy * map_info.z * 0.5) / map_info.z - 0.5;
	vec2 fi = floor(f);
	vec2 t = smoothstep(0.0, 1.0, f - fi);
	ivec2 ip = ivec2(fi);
	vec3 c00 = class_color(class_at_px(ip), p, n1, n2, n3, fade, rough);
	vec3 c10 = class_color(class_at_px(ip + ivec2(1, 0)), p, n1, n2, n3, fade, rough);
	vec3 c01 = class_color(class_at_px(ip + ivec2(0, 1)), p, n1, n2, n3, fade, rough);
	vec3 c11 = class_color(class_at_px(ip + ivec2(1, 1)), p, n1, n2, n3, fade, rough);
	vec3 col = mix(mix(c00, c10, t.x), mix(c01, c11, t.x), t.y);

	// Dik yamaçlarda kaya
	float slope = 1.0 - normalize(wnorm).y;
	float rock = smoothstep(0.30, 0.46, slope + (n2 - 0.5) * 0.18);
	rock = max(rock, smoothstep(2400.0, 2900.0, p.y + n1 * 400.0) * smoothstep(0.08, 0.2, slope));
	vec3 rockc = mix(vec3(0.20, 0.19, 0.18), vec3(0.36, 0.34, 0.31), n3) * (0.8 + 0.4 * n2);
	col = mix(col, rockc, rock);

	// Kar: yüksek ve çok dik olmayan yerler
	float snow = smoothstep(3050.0, 3250.0, p.y + (n1 - 0.5) * 500.0) * (1.0 - smoothstep(0.35, 0.55, slope));
	col = mix(col, vec3(0.86, 0.89, 0.94), snow);

	// Sahil çakılı
	float beach = smoothstep(2.2, 0.8, p.y + (n2 - 0.5) * 1.2) * step(-8.0, p.y);
	col = mix(col, mix(vec3(0.30, 0.29, 0.27), vec3(0.45, 0.43, 0.39), n3), beach);

	ALBEDO = col;
	ROUGHNESS = rough;
	SPECULAR = 0.12;
	NORMAL_MAP = texture(detail_normal, p.xz / 6.0).rgb;
	NORMAL_MAP_DEPTH = 0.5 * fade;
}
