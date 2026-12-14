// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// A snowflake in the air: surface data only, lit by the light pass. The snow that lies on the
// ground is made there too (light-frag, snow cover).
flat in vec3 vPlace;

layout(location = 0) out vec4 outSurface;  // ramp id (0: nothing), shade in light levels
layout(location = 1) out vec4 outNormal;   // facing, and 1 for an object (it gets edges)
layout(location = 2) out vec4 outPosition; // where it is lit

const float SNOW = 6.0;                   // its ramp

void main() {
	outSurface = vec4(SNOW, 1.2, 0.0, 1.0); // a little brighter than the snow on the ground
	outNormal = vec4(0.0, 1.0, 0.0, 0.0);
	outPosition = vec4(vPlace, 1.0);
}
