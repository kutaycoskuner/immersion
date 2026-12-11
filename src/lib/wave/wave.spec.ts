// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-11
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// Tests for the wave page's pure parts: the parser with t as its variable (expr.ts, from imge),
// the presets' formulas against Euler's formula and the Fourier sum, and the curve sampling
// that breaks where a formula is not defined.
// Run: pnpm test:unit --run
import { describe, expect, it } from 'vitest';
import { compile, isError } from './expr';
import { compileWave, sampleAt, sampleCurve } from './curve';
import { WAVES, waveById } from './waves';
import { render } from 'svelte/server';
import WaveDescription from '$lib/components/WaveDescription.svelte';
import { fromPreset } from '$lib/stores/wave';

describe('expr with t as the variable', () => {
	it('reads t as the variable, every other name as a parameter', () => {
		const c = compile('e^(a*t)*cos(omega*t)', 't');
		if (isError(c)) throw new Error(c.message);
		expect(c.params).toEqual(['a', 'omega']);
		expect(c.fn(1, { a: 0, omega: Math.PI })).toBeCloseTo(-1, 12);
	});

	it('skips a "f(t) =" in front, keeps x a parameter, still reads x by default', () => {
		const c = compile('f(t) = x*t', 't');
		if (isError(c)) throw new Error(c.message);
		expect(c.params).toEqual(['x']);
		expect(c.fn(2, { x: 3 })).toBe(6);
		const d = compile('y = 2x');
		expect(!isError(d) && d.fn(4, {})).toBe(8);
	});

	it('says where a formula is wrong', () => {
		const c = compile('sin(t', 't');
		expect(isError(c) && c.message).toBe('missing )');
	});
});

describe('presets', () => {
	const params = (id: string) =>
		Object.fromEntries(Object.entries(waveById(id).params).map(([n, p]) => [n, p.value]));
	const formulas = (id: string) => {
		const w = waveById(id);
		const f = compileWave(w.re, w.im);
		if (!f.ok) throw new Error(f.error.message);
		return f;
	};

	it('every preset compiles, and knows every parameter its formulas use', () => {
		for (const w of WAVES) {
			const f = compileWave(w.re, w.im);
			expect(f.ok).toBe(true);
			if (f.ok) expect(Object.keys(w.params).sort()).toEqual(f.params);
		}
	});

	it('the complex exponential is Euler: on the unit circle for a = 0, a half turn at t = 1', () => {
		const f = formulas('exponential');
		const p = params('exponential'); // a = 0, omega = pi
		for (const t of [0, 0.3, 1.7, 3.2]) {
			const s = sampleAt(f, p, t);
			expect(Math.hypot(s.re, s.im)).toBeCloseTo(1, 12);
		}
		const half = sampleAt(f, p, 1);
		expect(half.re).toBeCloseTo(-1, 12);
		expect(half.im).toBeCloseTo(0, 12);
	});

	it('with a > 0 it spirals out: |z| = e^(a t)', () => {
		const f = formulas('exponential');
		const s = sampleAt(f, { a: 0.2, omega: Math.PI }, 3);
		expect(Math.hypot(s.re, s.im)).toBeCloseTo(Math.exp(0.6), 12);
	});

	it('the square wave sums three odd harmonics: 1 - 1/3 + 1/5 at a quarter turn', () => {
		const f = formulas('square');
		expect(sampleAt(f, { omega: Math.PI }, 0.5).im).toBeCloseTo(1 - 1 / 3 + 1 / 5, 12);
	});
});

describe('the description', () => {
	// KaTeX shows a bad formula in red instead of throwing: look for its error class
	it('renders without KaTeX errors for every preset, and for a broken formula', () => {
		const states = [
			...WAVES.map((w) => fromPreset(w)),
			{ ...fromPreset(WAVES[0]), re: 'cos(omega*t' }
		];
		for (const wave of states)
			for (const t of [0, 1.3, 4]) {
				const page = render(WaveDescription, { props: { wave, t } });
				expect(page.body).toContain('class="katex"');
				expect(page.body).not.toContain('katex-error');
			}
	});
});

describe('sampleCurve', () => {
	it('covers the range in one run when the formulas are defined everywhere', () => {
		const f = compileWave('cos(t)', 'sin(t)');
		if (!f.ok) throw new Error('no');
		const runs = sampleCurve(f, {}, 0, 4, 100);
		expect(runs).toHaveLength(1);
		expect(runs[0]).toHaveLength(101);
		expect(runs[0][100].t).toBeCloseTo(4, 12);
	});

	it('breaks where a formula is not defined', () => {
		const f = compileWave('ln(abs(t - 2))', '0'); // -infinity at t = 2
		if (!f.ok) throw new Error('no');
		const runs = sampleCurve(f, {}, 0, 4, 100);
		expect(runs.length).toBe(2);
		expect(runs.flat().every((s) => Number.isFinite(s.re))).toBe(true);
	});
});
