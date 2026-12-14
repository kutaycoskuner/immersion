// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The objects' edges, then up to the screen: each screen pixel takes the picture pixel it lies
// in. An edge is one pixel wide because only one of the two pixels at it is drawn: the nearer
// one at an outline, the one facing up more at a fold.
uniform highp sampler2D uTexLight;
uniform highp sampler2D uTexSurface;
uniform highp sampler2D uTexNormal;
uniform highp sampler2D uTexPosition;
uniform highp sampler2D uTexSun;

uniform vec2 uScreen;
uniform float uPixel;                    // screen pixels per picture pixel
uniform vec2 uShift;                     // how far the camera is from the picture's whole pixel
uniform vec3 uEye;
uniform vec3 uForward;
uniform vec3 uBackground;
uniform int uStage;                      // src/lib/pixelworld/stages.ts

layout(location = 0) out vec4 outColor;

const float OUTLINE_DARK = 0.55;
const float FOLD_LIGHT = 1.28;
const float STEP_BACK = 0.35;            // units a neighbour lies further back at an outline

// -------------------------------------------------------------
// depth from the position texture
// -------------------------------------------------------------
float distanceAt(ivec2 at) {
	if (texelFetch(uTexSurface, at, 0).r < 0.5) return 1e6;
	return dot(texelFetch(uTexPosition, at, 0).xyz - uEye, uForward);
}

// -------------------------------------------------------------
// outlines: depth edges (outer) and normal edges (inner)
// -------------------------------------------------------------
// the factor for the colour: darker on an outline, lighter on a fold, else 1
float edge(ivec2 at) {
	vec4 here = texelFetch(uTexNormal, at, 0);
	if (here.a < 0.5) return 1.0;        // only objects have edges
	float distanceHere = distanceAt(at);
	bool outline = false;
	bool fold = false;
	ivec2 around[4] = ivec2[4](ivec2(1, 0), ivec2(-1, 0), ivec2(0, 1), ivec2(0, -1));
	for (int i = 0; i < 4; i++) {
		ivec2 next = at + around[i];
		vec4 there = texelFetch(uTexNormal, next, 0);
		float back = distanceAt(next) - distanceHere;
		if (back > STEP_BACK) outline = true;
		else if (there.a > 0.5 && abs(back) < STEP_BACK && dot(here.xyz, there.xyz) < 0.75) {
			// the fold belongs to the side that faces up more
			vec3 up = vec3(0.3, 1.0, 0.2);
			if (dot(here.xyz - there.xyz, up) > 0.01) fold = true;
		}
	}
	return outline ? OUTLINE_DARK : fold ? FOLD_LIGHT : 1.0;
}

void main() {
	// -------------------------------------------------------------
	// pixelation: upscaling, with the camera snap given back (uShift)
	// -------------------------------------------------------------
	vec2 picture = vec2(textureSize(uTexLight, 0));
	ivec2 at = ivec2(floor((gl_FragCoord.xy - uScreen * 0.5) / uPixel + picture * 0.5 + uShift));

	// -------------------------------------------------------------
	// stages: one of the textures this pass reads
	// -------------------------------------------------------------
	if (uStage == 6) {
		vec2 uv = (gl_FragCoord.xy - uScreen * 0.5) / min(uScreen.x, uScreen.y) + 0.5;
		bool inside = all(greaterThan(uv, vec2(0.0))) && all(lessThan(uv, vec2(1.0)));
		outColor = vec4(inside ? vec3(1.0 - texture(uTexSun, uv).r) : uBackground, 1.0);
		return;
	}

	vec4 surface = texelFetch(uTexSurface, at, 0);
	vec4 lit = texelFetch(uTexLight, at, 0);
	vec3 color;
	if (surface.r < 0.5) color = uBackground;
	else if (uStage == 1) color = lit.rgb;
	else if (uStage == 2) color = vec3(lit.a);
	else if (uStage == 3) {
		vec3 ramps[6] = vec3[6](vec3(0.3, 0.6, 0.35), vec3(0.5, 0.5, 0.6), vec3(0.9), vec3(1.0, 0.85, 0.5), vec3(0.4, 0.65, 0.9), vec3(0.95, 0.97, 1.0));
		color = ramps[int(surface.r + 0.5) - 1] * (1.0 + surface.g * 0.5);
	}
	else if (uStage == 4) color = texelFetch(uTexNormal, at, 0).xyz * 0.5 + 0.5;
	else if (uStage == 5) color = fract(texelFetch(uTexPosition, at, 0).xyz);
	else color = lit.rgb * edge(at);

	outColor = vec4(color, 1.0);
}
