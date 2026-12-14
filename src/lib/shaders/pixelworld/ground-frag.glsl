// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The ground under the grass: its ramp with no shade, so a gap between tufts does not show.
in vec3 vPosition;
in vec3 vNormal;
flat in float vRamp;

layout(location = 0) out vec4 outSurface;  // ramp id (0: nothing), shade in light levels
layout(location = 1) out vec4 outNormal;   // facing, and 1 for an object (it gets edges)
layout(location = 2) out vec4 outPosition; // where it is lit

void main() {
	// -------------------------------------------------------------
	// deferred shading: describe the surface, no light here
	// -------------------------------------------------------------
	outSurface = vec4(vRamp, 0.0, 0.0, 1.0);
	outNormal = vec4(normalize(vNormal), 0.0);
	outPosition = vec4(vPosition, 1.0);
}
