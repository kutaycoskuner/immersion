// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// A raindrop: a line one pixel wide, then a small splash. It writes surface data like everything
// else, so the light pass darkens it at night and the lamp lights it.
flat in vec2 vHead;
flat in vec2 vTail;
flat in vec3 vPlace;
flat in float vSplash;

layout(location = 0) out vec4 outSurface;  // ramp id (0: nothing), shade in light levels
layout(location = 1) out vec4 outNormal;   // facing, and 1 for an object (it gets edges)
layout(location = 2) out vec4 outPosition; // where it is lit

const float RAIN = 5.0;                   // its ramp

void main() {
	vec2 at = floor(gl_FragCoord.xy);
	if (vSplash > 0.0) {
		// -------------------------------------------------------------
		// splash: two drawings, close to the ground and then apart
		// -------------------------------------------------------------
		vec2 from = vec2(abs(at.x - vHead.x), at.y - vHead.y);
		vec2 drop = vSplash < 0.5 ? vec2(1.0, 0.0) : vec2(2.0, 1.0);
		if (from != drop) discard;
	} else {
		// -------------------------------------------------------------
		// streak: one pixel per row, as a pixel artist draws a steep line
		// -------------------------------------------------------------
		float along = (at.y - vHead.y) / max(abs(vTail.y - vHead.y), 1.0);
		if (at.x != floor(mix(vHead.x, vTail.x, clamp(along, 0.0, 1.0)) + 0.5)) discard;
	}

	outSurface = vec4(RAIN, 0.0, 0.0, 1.0);
	outNormal = vec4(0.0, 1.0, 0.0, 0.0);
	outPosition = vec4(vPlace, 1.0);
}
