// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The objects: one ramp each, with a few worn pixels.
in vec3 vPosition;
in vec3 vNormal;
flat in float vRamp;

layout(location = 0) out vec4 outSurface;  // ramp id (0: nothing), shade in light levels
layout(location = 1) out vec4 outNormal;   // facing, and 1 for an object (it gets edges)
layout(location = 2) out vec4 outPosition; // where it is lit

float hash(vec3 p) {
	return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
}

void main() {
	vec3 normal = normalize(vNormal);
	// -------------------------------------------------------------
	// worn pixels: hash on a 3D grid
	// -------------------------------------------------------------
	// patches of 1/6 x 1/12 unit; taken a little inside, so a face does not flicker between two
	float patchy = hash(floor((vPosition - normal * 0.02) * vec3(6.0, 12.0, 6.0)));
	float shade = patchy > 0.93 ? 0.6 : patchy < 0.12 ? -0.6 : 0.0;

	// -------------------------------------------------------------
	// deferred shading: describe the surface, no light here
	// -------------------------------------------------------------
	outSurface = vec4(vRamp, shade, 0.0, 1.0);
	outNormal = vec4(normal, 1.0);
	outPosition = vec4(vPosition, 1.0);
}
