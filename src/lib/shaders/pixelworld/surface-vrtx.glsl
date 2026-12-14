// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-12
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// Ground and objects: position and normal in the world, the surface's ramp.
in float ramp;

out vec3 vPosition;
out vec3 vNormal;
flat out float vRamp;

void main() {
	vec4 world = modelMatrix * vec4(position, 1.0);
	vPosition = world.xyz;
	vNormal = mat3(modelMatrix) * normal; // objects are turned and moved, not squeezed
	vRamp = ramp;
	gl_Position = projectionMatrix * viewMatrix * world;
}
