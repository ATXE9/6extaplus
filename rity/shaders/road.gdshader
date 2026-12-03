shader_type spatial;
render_mode cull_disabled;

uniform sampler2D noise_tex : repeat_enable, filter_linear_mipmap;
varying float rtype;
varying vec3 wpos;

void vertex() {
	rtype = floor(COLOR.r * 255.0 + 0.5);
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vec4 v = MODELVIEW_MATRIX * vec4(VERTEX, 1.0);
	float d = length(v.xyz);
	// Araziye gömülmemesi için kameraya doğru hafifçe çek (büyük yollar üstte)
	float bias = 0.12 + (8.0 - rtype) * 0.015;
	v.xyz -= normalize(v.xyz) * min(bias + d * 0.004, d * 0.5);
	POSITION = PROJECTION_MATRIX * v;
}

void fragment() {
	float u = UV.x;
	float v = UV.y;
	float n = texture(noise_tex, wpos.xz / 3.0).r;
	float n2 = texture(noise_tex, wpos.xz / 23.0).g;
	vec3 col;
	float rough = 0.85;
	float aa = clamp(1.0 - length(VERTEX) / 120.0, 0.0, 1.0);
	if (rtype < 5.5) {
		col = vec3(0.075, 0.075, 0.08) * (0.85 + 0.3 * n) + (n2 - 0.5) * 0.02;
		if (rtype > 4.5) col *= 1.35;
		if (rtype < 2.5) {
			float edge = step(u, 0.035) + step(0.965, u);
			col = mix(col, vec3(0.75), edge * aa);
		}
		if (rtype < 3.5) {
			float dash = step(abs(u - 0.5), 0.018) * step(fract(v / 10.0), 0.5);
			col = mix(col, rtype < 1.5 ? vec3(0.75) : vec3(0.7, 0.55, 0.1), dash * aa);
		}
		float shoulder = smoothstep(0.0, 0.05, u) * smoothstep(1.0, 0.95, u);
		col = mix(vec3(0.15, 0.14, 0.12), col, shoulder);
	} else if (rtype < 6.5) { // stabilize yol
		col = mix(vec3(0.20, 0.17, 0.13), vec3(0.28, 0.25, 0.20), n);
		float tracks = smoothstep(0.08, 0.0, abs(abs(u - 0.5) - 0.25));
		col = mix(col, vec3(0.14, 0.12, 0.09), tracks * 0.7);
		col = mix(vec3(0.12, 0.2, 0.05), col, smoothstep(0.0, 0.12, u) * smoothstep(1.0, 0.88, u));
	} else { // patika
		col = mix(vec3(0.22, 0.18, 0.12), vec3(0.30, 0.26, 0.19), n);
		col = mix(vec3(0.12, 0.2, 0.05), col, smoothstep(0.0, 0.25, u) * smoothstep(1.0, 0.75, u));
	}
	ALBEDO = col;
	ROUGHNESS = rough;
}
