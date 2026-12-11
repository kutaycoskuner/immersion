// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-11
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The wave page's curve, pure: the two formulas Re(t), Im(t) (compiled by expr.ts) sampled
// over the time shown, split where they are not defined (a NaN or an infinity breaks the line
// instead of drawing a jump), and one point at a given time. WaveScene.svelte draws them; the
// projections are the same samples with one coordinate dropped.
import { compile, isError, type Compiled, type ExprError } from '$lib/wave/expr';

/** z at time t: its real and imaginary part. */
export interface Sample {
	t: number;
	re: number;
	im: number;
}

/** Both formulas compiled with t as the variable, or the first error (which formula, where). */
export type WaveFormulas =
	| { ok: true; re: Compiled; im: Compiled; params: string[] }
	| { ok: false; part: 're' | 'im'; error: ExprError };

export function compileWave(re: string, im: string): WaveFormulas {
	const r = compile(re, 't');
	if (isError(r)) return { ok: false, part: 're', error: r };
	const i = compile(im, 't');
	if (isError(i)) return { ok: false, part: 'im', error: i };
	return { ok: true, re: r, im: i, params: [...new Set([...r.params, ...i.params])].sort() };
}

/** z at time t; NaN parts where a formula is not defined. */
export function sampleAt(
	f: { re: Compiled; im: Compiled },
	params: Record<string, number>,
	t: number
): Sample {
	return { t, re: f.re.fn(t, params), im: f.im.fn(t, params) };
}

/**
 * The curve from t0 to t1 in `count` steps, as runs of defined samples (a break wherever a
 * part is NaN or infinite, or jumps further than `maxJump` between neighbours).
 */
export function sampleCurve(
	f: { re: Compiled; im: Compiled },
	params: Record<string, number>,
	t0: number,
	t1: number,
	count = 600,
	maxJump = 10
): Sample[][] {
	const runs: Sample[][] = [];
	let run: Sample[] = [];
	for (let k = 0; k <= count; k++) {
		const s = sampleAt(f, params, t0 + ((t1 - t0) * k) / count);
		const ok = Number.isFinite(s.re) && Number.isFinite(s.im);
		const last = run[run.length - 1];
		const jump = last && Math.hypot(s.re - last.re, s.im - last.im) > maxJump;
		if (!ok || jump) {
			if (run.length > 1) runs.push(run);
			run = ok ? [s] : [];
		} else run.push(s);
	}
	if (run.length > 1) runs.push(run);
	return runs;
}
