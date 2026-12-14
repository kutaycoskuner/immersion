// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// Snowflakes, without any state, like the rain (rain-vrtx): a flake sinks, swings from side to
// side and starts again above another place. One or two picture pixels wide.
in vec4 random;        // 0..1 each, per flake

uniform float uTime;
uniform float uWind;
uniform vec2 uWindDirection;
uniform float uAmount;  // 0..1 of the flakes fall
uniform vec2 uPicture;

flat out vec3 vPlace;   // in the world, where it is lit

const float HEIGHT = 13.0;     // units it falls
const float SPEED = 1.9;       // units a second
const float SWING = 0.35;      // units to each side
const float SLANT = 1.1;       // units sideways per unit down, at full wind

vec2 hash2(vec2 p) {
	return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}

void main() {
	// -------------------------------------------------------------
	// stateless particle: sink and swing, again somewhere else
	// -------------------------------------------------------------
	float clock = uTime * SPEED * (0.75 + 0.5 * random.z) / HEIGHT + random.x;
	float y = HEIGHT * (1.0 - fract(clock)) + 0.3;
	vec2 spot = (hash2(random.zw * 91.7 + mod(floor(clock), 512.0)) - 0.5) * FIELD;
	float swing = uTime * (0.8 + random.w) + random.z * 6.28;
	spot += vec2(sin(swing), cos(swing * 0.7)) * SWING - uWindDirection * SLANT * uWind * y;
	vPlace = vec3(spot.x, y, spot.y);

	// -------------------------------------------------------------
	// a square on the screen, whole pixels
	// -------------------------------------------------------------
	vec4 clip = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
	float size = random.w > 0.65 ? 2.0 : 1.0;
	vec2 at = floor((clip.xy / clip.w * 0.5 + 0.5) * uPicture) + vec2(position.x + 0.5, position.y) * size;
	gl_Position = vec4(at / uPicture * 2.0 - 1.0, clip.z / clip.w, 1.0);
	if (random.y >= uAmount) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // not falling: out of sight
}
