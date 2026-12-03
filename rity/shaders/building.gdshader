shader_type spatial;
render_mode cull_back;

void fragment() {
	vec3 c = COLOR.rgb;
	float dist = length(VERTEX);
	if (UV2.x > 0.5) {
		float u = UV.x;
		float v = UV.y; // çatı hizasından aşağı metre
		float fl = fract(v / 3.0);
		float cl = fract(u / 3.3);
		float win = step(0.3, fl) * step(fl, 0.75) * step(0.3, cl) * step(cl, 0.7) * step(0.9, v) * step(1.4, UV2.y - v);
		win *= clamp(1.0 - dist / 600.0, 0.0, 1.0);
		float sill = step(0.75, fl) * step(fl, 0.8) * step(0.25, cl) * step(cl, 0.75) * step(0.9, v) * step(1.4, UV2.y - v);
		vec3 wc = vec3(0.04, 0.06, 0.08) + vec3(0.1, 0.12, 0.13) * fract(sin(floor(u / 3.3) * 17.0 + floor(v / 3.0) * 7.0) * 43758.0);
		c = mix(c, wc, win);
		c = mix(c, c * 1.15, sill);
		// zemin kotu koyu bant
		c *= mix(0.75, 1.0, smoothstep(0.0, 0.6, UV2.y - v));
		ROUGHNESS = mix(0.9, 0.15, win);
		SPECULAR = mix(0.3, 0.7, win);
	} else {
		ROUGHNESS = 0.6;
	}
	ALBEDO = c;
}
