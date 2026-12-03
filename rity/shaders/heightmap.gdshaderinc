// Rity: ortak yükseklik haritası fonksiyonları (World.height_at ile birebir aynı)
global uniform sampler2D heightmap;
global uniform sampler2D landmap;
global uniform vec4 map_info; // genişlik, yükseklik, hücre (m), -
global uniform vec3 player_pos;

float raw_h(ivec2 p) {
	p = clamp(p, ivec2(0), ivec2(int(map_info.x) - 1, int(map_info.y) - 1));
	vec2 rg = texelFetch(heightmap, p, 0).rg;
	return (floor(rg.r * 255.0 + 0.5) + floor(rg.g * 255.0 + 0.5) * 256.0) * 0.1 - 100.0;
}

float height_at(vec2 xz) {
	vec2 f = (xz + map_info.xy * map_info.z * 0.5) / map_info.z - 0.5;
	vec2 i = floor(f);
	vec2 t = f - i;
	ivec2 p = ivec2(i);
	float a = mix(raw_h(p), raw_h(p + ivec2(1, 0)), t.x);
	float b = mix(raw_h(p + ivec2(0, 1)), raw_h(p + ivec2(1, 1)), t.x);
	return mix(a, b, t.y);
}

int class_at_px(ivec2 p) {
	p = clamp(p, ivec2(0), ivec2(int(map_info.x) - 1, int(map_info.y) - 1));
	return int(floor(texelFetch(landmap, p, 0).r * 255.0 + 0.5));
}

int class_at(vec2 xz) {
	return class_at_px(ivec2(floor((xz + map_info.xy * map_info.z * 0.5) / map_info.z)));
}
