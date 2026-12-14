// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// A tuft of grass: a sprite standing at `foot`, always facing the viewer. Its foot is put on a
// whole pixel of the picture and its size is a whole number of pixels, so the sprite is drawn
// pixel for pixel instead of being sampled between them.
in vec3 foot;
in float sprite;
in float marked;       // 1: its quad is drawn when uQuads is on

uniform vec2 uPicture;
uniform float uSpriteHeight;
uniform float uSpriteSize;
uniform bool uQuads;
uniform vec2 uWindDirection;

out vec2 vPixel;       // in the sprite, in its pixels, from the bottom left
flat out float vSprite;
flat out vec3 vFoot;
flat out float vMarked;
flat out float vAcross; // -1..1, the wind to the left or right of the view

void main() {
	// -------------------------------------------------------------
	// billboarding on the screen, snapped to pixels
	// -------------------------------------------------------------
	// only the foot is projected; the quad's corners are added as whole pixels
	vec4 clip = projectionMatrix * viewMatrix * vec4(foot, 1.0);
	// pixels one unit takes here; the same everywhere with the orthographic camera
	float perUnit = projectionMatrix[1][1] * uPicture.y * 0.5 / clip.w;
	float size = max(2.0, 2.0 * round(uSpriteHeight * perUnit * 0.5));
	if (abs(size - uSpriteSize) < 2.5) size = uSpriteSize; // drawn for this zoom: pixel for pixel
	vec2 at = round((clip.xy / clip.w * 0.5 + 0.5) * uPicture);
	at += vec2(position.x, position.y) * size; // x -0.5..0.5, y 0..1
	// -------------------------------------------------------------
	// depth of the billboard
	// -------------------------------------------------------------
	// the depth of a tuft standing upright, so objects cut it where they should
	vec4 raised = projectionMatrix * viewMatrix * vec4(foot + vec3(0.0, position.y * uSpriteHeight, 0.0), 1.0);

	// -------------------------------------------------------------
	// pass to fragment: flat, the same for the whole tuft
	// -------------------------------------------------------------
	vPixel = vec2(position.x + 0.5, position.y) * uSpriteSize;
	vSprite = sprite;
	vFoot = foot;
	vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
	vAcross = clamp(dot(right.xz, uWindDirection) * 1.2, -1.0, 1.0);
	vMarked = uQuads ? marked : 0.0;
	gl_Position = vec4((at / uPicture * 2.0 - 1.0) * raised.w, raised.z, raised.w);
	gl_Position.z -= vMarked * 0.02 * raised.w; // a shown quad is not covered by other tufts
}
