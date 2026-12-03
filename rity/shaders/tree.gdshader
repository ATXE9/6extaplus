shader_type spatial;
render_mode cull_back;

varying vec3 tint;

void vertex() {
	vec3 o = MODEL_MATRIX[3].xyz;
	float ph = o.x * 0.37 + o.z * 0.23;
	float sway = sin(TIME * 1.3 + ph) * 0.05 + sin(TIME * 2.7 + ph * 1.7) * 0.02;
	VERTEX.x += sway * max(VERTEX.y - 1.0, 0.0);
	VERTEX.z += sway * 0.6 * max(VERTEX.y - 1.0, 0.0);
	tint = COLOR.rgb * (0.75 + 0.5 * INSTANCE_CUSTOM.r);
}

void fragment() {
	ALBEDO = tint;
	ROUGHNESS = 0.9;
	SPECULAR = 0.2;
	BACKLIGHT = vec3(0.12, 0.18, 0.05);
}
