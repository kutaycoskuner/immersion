// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The light, for every surface at once: how much reaches a pixel, counted in whole levels,
// and its ramp's colour at that level.
uniform highp sampler2D uTexSurface;
uniform highp sampler2D uTexNormal;
uniform highp sampler2D uTexPosition;
uniform highp sampler2D uTexSun;         // the objects' depth from the sun

uniform vec3 uRamps[RAMP_COLORS];        // LEVELS colours per ramp, one ramp after another
uniform vec3 uSunDirection;              // towards the sun or the moon
uniform float uSunStrength;
uniform mat4 uSunMatrix;                 // world to the sun's picture, 0..1
uniform float uAmbient;                  // light that also reaches the shadows
uniform vec3 uLitTint;
uniform vec3 uShadeTint;
uniform float uClouds;
uniform vec2 uWindDirection;
uniform float uCloudTime;                // seconds, faster with the wind
uniform vec3 uWeatherTint;
uniform float uWet;                      // 0..1
uniform float uSnowCover;                // 0..1 of the ground lies under snow
uniform float uFlash;                    // 0..1, lightning
uniform vec3 uLampPosition;
uniform float uLampStrength;
uniform float uTime;

layout(location = 0) out vec4 outColor;  // the colour, and the level (0..1) as alpha

const float PATCHES = 1.7;               // levels between the darkest and the lightest patch
const float LAMP_REACH = 5.0;            // units
const float LAMP_STEPS = 4.0;            // rings of lamp colour
const vec3 LAMP_TINT = vec3(1.26, 1.02, 0.62);
const float LAMP_RAMP = 4.0;
const float RAIN_RAMP = 5.0;
const float SNOW_RAMP = 6.0;

// -------------------------------------------------------------
// value noise
// -------------------------------------------------------------
// random numbers on a grid, blended smoothly between; clumps: three octaves of it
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
float clumps(vec2 p) {
	return noise(p) * 0.6 + noise(p * 2.3 + 7.0) * 0.28 + noise(p * 5.1 + 3.0) * 0.12;
}

// -------------------------------------------------------------
// object shadows: shadow map
// -------------------------------------------------------------
// 1 in the sun, 0 behind an object. The two small numbers are the bias: without it a surface
// shadows itself in stripes
float sunReaches(vec3 p, vec3 normal) {
	vec3 at = (uSunMatrix * vec4(p + normal * 0.06, 1.0)).xyz;
	if (any(lessThan(at, vec3(0.0))) || any(greaterThan(at, vec3(1.0)))) return 1.0;
	return at.z - 0.0006 > texture(uTexSun, at.xy).r ? 0.0 : 1.0;
}

// -------------------------------------------------------------
// cloud shadows: drifting noise
// -------------------------------------------------------------
// 1 under clear sky, down to 0.25 under the middle of a cloud; they drift
float cloudLight(vec3 p) {
	vec2 at = p.xz - uSunDirection.xz / max(uSunDirection.y, 0.3) * p.y;
	float cover = clumps(at * 0.11 - uWindDirection * 0.055 * uCloudTime + 20.0);
	float edge = mix(0.95, 0.3, uClouds);
	return 1.0 - 0.75 * smoothstep(edge, edge + 0.16, cover) * step(0.001, uClouds);
}

void main() {
	// -------------------------------------------------------------
	// deferred shading: read what the surface pass wrote
	// -------------------------------------------------------------
	ivec2 at = ivec2(gl_FragCoord.xy);
	vec4 surface = texelFetch(uTexSurface, at, 0);
	if (surface.r < 0.5) {
		outColor = vec4(0.0);
		return;
	}
	vec3 normal = texelFetch(uTexNormal, at, 0).xyz;
	vec3 p = texelFetch(uTexPosition, at, 0).xyz;
	float ramp = floor(surface.r + 0.5);
	float shade = surface.g;

	// -------------------------------------------------------------
	// snow cover: the ramp is swapped, patch by patch
	// -------------------------------------------------------------
	// what lies flat gets white where the noise is below the cover, so the patches grow; grass is
	// covered tuft by tuft (one foot each), the accent blades and the flowers look out
	bool flatTop = ramp == 1.0 || (ramp == 2.0 && normal.y > 0.6);
	if (uSnowCover > 0.0 && flatTop && surface.b < 0.5) {
		float height = noise(p.xz * 0.6 + 40.0) * 0.6 + noise(p.xz * 1.9 + 9.0) * 0.4;
		if (height < uSnowCover * 1.15 - 0.12) {
			ramp = SNOW_RAMP;
			shade = shade * 0.5 + 0.9; // snow throws light back
		}
	}

	// -------------------------------------------------------------
	// flat patches: low-frequency noise on the shade
	// -------------------------------------------------------------
	// the meadow is not even: wide patches of lusher and drier grass, each one flat colour.
	// Only wide noise here: fine noise breaks the patches into grain
	if (ramp == 1.0 || ramp == SNOW_RAMP) shade += (noise(p.xz * 0.2) * 0.8 + noise(p.xz * 0.5 + 5.0) * 0.2 - 0.5) * PATCHES;
	if (ramp == 1.0 || ramp == 2.0) shade -= 0.45 * uWet; // wet is darker

	// -------------------------------------------------------------
	// directional light: sun or moon
	// -------------------------------------------------------------
	float direct = max(dot(normal, uSunDirection), 0.0);
	// blades stand up: they catch a low sun the flat ground would miss
	if (ramp == 1.0 || ramp == 3.0 || ramp >= RAIN_RAMP) direct = mix(direct, 0.62, 0.5);
	direct *= uSunStrength;
	direct *= sunReaches(p, normal) * cloudLight(p);

	// -------------------------------------------------------------
	// point light: the lamp
	// -------------------------------------------------------------
	// less with the distance, none from LAMP_REACH on
	vec3 toLamp = uLampPosition - p;
	float near = clamp(1.0 - length(toLamp) / LAMP_REACH, 0.0, 1.0);
	float facing = max(dot(normal, normalize(toLamp)), 0.0) * 0.7 + 0.3;
	float lamp = near * near * facing * uLampStrength * 2.2;
	lamp *= 1.0 - 0.75 * smoothstep(0.1, 0.5, direct); // hardly seen in full sun

	// -------------------------------------------------------------
	// color quantization
	// -------------------------------------------------------------
	// the light counted in levels, the level an index into the ramp; the shade is added before
	// the floor, so it moves a pixel over an edge sooner or later
	float light = (uAmbient + direct + lamp * 0.7 + uFlash * 0.4) * float(LEVELS);
	int level = clamp(int(floor(light + shade)), 0, LEVELS - 1);
	vec3 color = uRamps[(int(ramp) - 1) * LEVELS + level];

	// -------------------------------------------------------------
	// color quantization of the lamp's tint
	// -------------------------------------------------------------
	// in steps too, else it would bring a gradient back
	float glow = clamp(floor((lamp + shade * 0.08) * LAMP_STEPS + 0.35) / LAMP_STEPS, 0.0, 1.0);
	if (ramp != LAMP_RAMP) {
		color *= direct > 0.12 ? uLitTint : uShadeTint;
		color *= mix(uWeatherTint, vec3(1.05, 1.1, 1.25), uFlash);
		color = mix(color, uRamps[(int(ramp) - 1) * LEVELS + level] * LAMP_TINT, glow);
	}

	outColor = vec4(color, float(level) / float(LEVELS - 1));
}
