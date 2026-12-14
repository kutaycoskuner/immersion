// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// A pixel of a tuft. It is lit as the ground at the tuft's foot -- same place, same normal --
// so a tuft has one light over it and the edge of a light or a shadow follows the blades.
in vec2 vPixel;
flat in float vSprite;
flat in vec3 vFoot;
flat in float vAcross;                    // -1..1, the wind to the left or right of the view
flat in float vMarked;                   // 1: show the quad this tuft is drawn on

uniform sampler2D uSprites;
uniform float uSpriteCount;
uniform float uSpriteSize;
uniform float uTime;
uniform float uWind;
uniform vec2 uWindDirection;              // on the ground, where it blows to
uniform bool uFlowers;                    // false: they are left out, stem and blossom

layout(location = 0) out vec4 outSurface;  // ramp id (0: nothing), shade in light levels, 1: not under snow
layout(location = 1) out vec4 outNormal;   // facing, and 1 for an object (it gets edges)
layout(location = 2) out vec4 outPosition; // where it is lit

const float FRAMES = 8.0;                 // the wind moves in steps, this many a second
const float GUST_SPEED = 2.6;

// -------------------------------------------------------------
// value noise
// -------------------------------------------------------------
float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
		mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
		f.y
	);
}

void main() {
	// -------------------------------------------------------------
	// wind sway: whole rows by whole pixels
	// -------------------------------------------------------------
	// a gust is a patch of noise travelling over the field
	float time = floor(uTime * FRAMES) / FRAMES;
	float gust = smoothstep(0.45, 0.85, noise(vFoot.xz * 0.28 - uWindDirection * time * GUST_SPEED * 0.28));
	float flutter = 0.35 * sin(time * 5.0 + hash(vFoot.xz) * 6.28);

	// the higher a row, the further it leans -- by whole pixels, and in a curve: the foot stands
	float height = floor(vPixel.y) / uSpriteSize;
	float lean = round((gust * 3.2 * vAcross + flutter) * uWind * height * height * uSpriteSize * 0.17);
	float x = floor(vPixel.x) - lean;
	bool inside = x >= 0.0 && x < uSpriteSize;
	if (!inside && vMarked < 0.5) discard;

	// -------------------------------------------------------------
	// sprite lookup: one texel, not filtered
	// -------------------------------------------------------------
	ivec2 at = ivec2(int(x + vSprite * uSpriteSize), int(vPixel.y));
	vec4 pixel = inside ? texelFetch(uSprites, at, 0) : vec4(0.0);

	// -------------------------------------------------------------
	// debug: show the quad
	// -------------------------------------------------------------
	// a shown quad: its border in the lamp's colour (ramp 4), its empty pixels dark
	if (vMarked > 0.5) {
		vec2 cell = floor(vPixel);
		bool border = min(cell.x, cell.y) < 0.5 || max(cell.x, cell.y) > uSpriteSize - 1.5;
		if (border) pixel = vec4(4.0, 0.0, 0.0, 1.0);
		else if (pixel.r < 0.5) pixel = vec4(1.0, -3.0, 0.0, 1.0);
	}
	// -------------------------------------------------------------
	// alpha cutout: discard, no blending
	// -------------------------------------------------------------
	if (pixel.r < 0.5 || (!uFlowers && pixel.b > 0.5)) discard;

	// -------------------------------------------------------------
	// color pass from ground to grass
	// -------------------------------------------------------------
	// the ground's normal and the foot's position for every pixel of the tuft: the light pass
	// then gives all of them one colour, the one the ground has there
	// a bent tuft shows more of its blades to the sky
	float shade = pixel.g + gust * uWind * height * 0.5;

	float standsOut = abs(pixel.g) > 0.5 || pixel.b > 0.5 ? 1.0 : 0.0; // looks out of the snow
	outSurface = vec4(pixel.r, shade, standsOut, 1.0);
	outNormal = vec4(0.0, 1.0, 0.0, 0.0);
	outPosition = vec4(vFoot, 1.0);
}
