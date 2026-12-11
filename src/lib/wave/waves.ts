// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-11
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The wave page's starting curves, as data: each a point of the complex plane moving with time
// t, written as its two parts, Re(t) and Im(t), in the expression language of expr.ts, with
// its parameters' starting values and ranges. The page draws the curve along t and its three
// projections (WaveScene.svelte); every formula can be edited there, a preset is only where it
// starts. A new preset = an entry here.

/** A parameter's starting value and its slider's range. */
export interface ParamSpec {
	value: number;
	min: number;
	max: number;
	step: number;
}

export interface WavePreset {
	id: string;
	label: string;
	/** Re(t) and Im(t): the point z(t) = Re(t) + i Im(t). */
	re: string;
	im: string;
	/** Starting values and ranges; a name the formulas use but that is missing here gets
	 *  DEFAULT_PARAM. */
	params: Record<string, ParamSpec>;
}

/** The time shown: from 0 to this, along the t axis. */
export const T_MAX = 4;

/** A parameter none of the presets knows (typed in by hand). */
export const DEFAULT_PARAM: ParamSpec = { value: 1, min: -5, max: 5, step: 0.01 };

const OMEGA: ParamSpec = { value: Math.PI, min: 0, max: 2 * Math.PI, step: 0.01 };

export const WAVES: WavePreset[] = [
	{
		// Euler: e^((a + i omega) t) = e^(a t) (cos(omega t) + i sin(omega t)); a = 0 turns on
		// a circle (a helix along t), a > 0 spirals out, a < 0 spirals in
		id: 'exponential',
		label: 'complex exponential',
		re: 'e^(a*t)*cos(omega*t)',
		im: 'e^(a*t)*sin(omega*t)',
		params: { a: { value: 0, min: -0.5, max: 0.5, step: 0.01 }, omega: OMEGA }
	},
	{
		// a first look at Fourier: three turning arrows, each odd multiple of omega turning
		// faster and shorter -- their sum's imaginary part nears a square wave
		id: 'square',
		label: 'square wave (Fourier, 3 terms)',
		re: 'cos(omega*t) + cos(3*omega*t)/3 + cos(5*omega*t)/5',
		im: 'sin(omega*t) + sin(3*omega*t)/3 + sin(5*omega*t)/5',
		params: { omega: OMEGA }
	}
];

export function waveById(id: string): WavePreset {
	return WAVES.find((w) => w.id === id) ?? WAVES[0];
}
