// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// Rain, without any state: where a drop is follows from the time alone. Each drop falls, splashes
// for a moment and starts again somewhere else over the field. Its quad is the box, in picture
// pixels, around the streak; rain-frag draws the line in it.
in vec4 random;        // 0..1 each, per drop

uniform float uTime;
uniform float uWind;
uniform vec2 uWindDirection;
uniform float uAmount;  // 0..1 of the drops fall
uniform vec2 uPicture;

flat out vec2 vHead;    // the streak's ends, in picture pixels
flat out vec2 vTail;
flat out vec3 vPlace;   // in the world, where it is lit
flat out float vSplash; // 0 while falling, then 0..1

const float HEIGHT = 14.0;     // units it falls
const float SPEED = 21.0;      // units a second
const float LENGTH = 0.6;      // of the streak, units
const float SPLASH = 0.2;      // seconds
const float SLANT = 0.4;       // units sideways per unit down, at full wind

vec2 hash2(vec2 p) {
	return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}
vec3 project(vec3 p) {
	vec4 clip = projectionMatrix * viewMatrix * vec4(p, 1.0);
	return vec3((clip.xy / clip.w * 0.5 + 0.5) * uPicture, clip.z / clip.w);
}

void main() {
	// -------------------------------------------------------------
	// stateless particle: fall, splash, again somewhere else
	// -------------------------------------------------------------
	float fall = HEIGHT / SPEED;
	float clock = uTime / (fall + SPLASH) + random.x;
	float t = fract(clock) * (fall + SPLASH);
	vec2 spot = (hash2(random.zw * 91.7 + mod(floor(clock), 512.0)) - 0.5) * FIELD;
	float y = max(HEIGHT - SPEED * t, 0.0);
	vec2 slant = -uWindDirection * SLANT * uWind; // comes from where the wind does
	vec3 head = vec3(spot.x + slant.x * y, y, spot.y + slant.y * y);
	vec3 tail = head + vec3(slant.x, 1.0, slant.y) * LENGTH;

	vSplash = t > fall ? (t - fall) / SPLASH : 0.0;
	vPlace = head;
	if (vSplash > 0.0) head.y = tail.y = 0.4; // on the grass, not under it

	// -------------------------------------------------------------
	// its box on the screen, whole pixels
	// -------------------------------------------------------------
	vec3 headAt = project(head);
	vHead = floor(headAt.xy);
	vTail = floor(project(tail).xy);
	vec2 low = min(vHead, vTail);
	vec2 high = max(vHead, vTail) + 1.0;
	if (vSplash > 0.0) {
		low = vHead - vec2(2.0, 0.0);
		high = vHead + vec2(3.0, 2.0);
	}
	vec2 at = mix(low, high, vec2(position.x + 0.5, position.y));
	gl_Position = vec4(at / uPicture * 2.0 - 1.0, headAt.z, 1.0);
	if (random.y >= uAmount) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // not falling: out of sight
}
