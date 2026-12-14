// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-12
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// One triangle pair over the whole target; the fragment shaders read gl_FragCoord.
void main() {
	gl_Position = vec4(position.xy, 0.0, 1.0);
}
