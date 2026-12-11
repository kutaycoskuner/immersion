<script lang="ts">
	// -----------------------------------------------------------------------------------------
	//   author          : Kutay Coskuner
	//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
	//   last update     : 2026-12-11
	//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
	//                     Check outputs before relying on them.
	// -----------------------------------------------------------------------------------------
	// Description of the wave page: the live formulas for the current curve -- Euler's formula,
	// the three projections in their colours, the point and its projections at time t, the parameters'
	// values (and one turn's time for omega); the words around them are WAVE_SECTIONS in
	// $lib/waveDescriptions, laid out by DescriptionSections.
	import DescriptionSections from '$lib/components/DescriptionSections.svelte';
	import { WAVE_SECTIONS } from '$lib/waveDescriptions';
	import { WAVE_COLORS, paramValues, type WaveState } from '$lib/stores/wave';
	import { compileWave, sampleAt } from '$lib/wave/curve';
	import { colored, num } from '$lib/vectorTex';

	let { wave, t }: { wave: WaveState; t: number } = $props();

	const c = WAVE_COLORS;
	const SYMBOLS: Record<string, string> = {
		omega: '\\omega',
		alpha: '\\alpha',
		phi: '\\varphi',
		theta: '\\theta'
	};

	const formulas = $derived.by(() => {
		const f = compileWave(wave.re, wave.im);
		const values = f.ok ? paramValues(wave, f.params) : {};
		const s = f.ok ? sampleAt(f, values, t) : { t, re: NaN, im: NaN };
		const z = colored(c.curve, 'z');
		const params = f.ok
			? f.params
					.map((n) => `${SYMBOLS[n] ?? `\\mathit{${n}}`} = ${num(values[n])}`)
					.join(' \\qquad ')
			: '\\text{(fix the formula first)}';
		const omega = values.omega;
		const turn =
			omega !== undefined && omega > 0
				? ` \\qquad \\text{one turn: } \\frac{2\\pi}{\\omega} = ${num((2 * Math.PI) / omega)}`
				: '';
		return {
			euler: `${z}(t) = e^{(a + i\\omega)t} = e^{at}\\,(${colored(c.re, '\\cos\\omega t')} + i\\,${colored(c.im, '\\sin\\omega t')})`,
			projections: `\\begin{aligned} &${colored(c.plane, '(\\mathrm{Re}\\,z,\\ \\mathrm{Im}\\,z)')} && \\text{front plane: where the point runs} \\\\ &${colored(c.re, '(t,\\ \\mathrm{Re}\\,z)')} && \\text{floor} \\\\ &${colored(c.im, '(t,\\ \\mathrm{Im}\\,z)')} && \\text{back wall} \\end{aligned}`,
			now: f.ok
				? `${z}(${num(t)}) = ${colored(c.re, num(s.re))} + ${colored(c.im, num(s.im))}\\,i \\qquad |${z}| = ${num(Math.hypot(s.re, s.im))}`
				: '\\text{(fix the formula first)}',
			params: params + turn
		};
	});
</script>

<DescriptionSections sections={WAVE_SECTIONS} {formulas} />
