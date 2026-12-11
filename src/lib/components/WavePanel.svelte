<script lang="ts">
	// -----------------------------------------------------------------------------------------
	//   author          : Kutay Coskuner
	//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
	//   last update     : 2026-12-11
	//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
	//                     Check outputs before relying on them.
	// -----------------------------------------------------------------------------------------
	// Panel of the wave page, in the transformations page's style:
	//   presets    the starting curves ($lib/wave/waves) as buttons; one is lit while the
	//              formulas are still its own
	//   time bar   ▶ runs t from 0 to T_MAX and over again (1 unit a second); drag to set it
	//   formulas   Re(t) = and Im(t) =, typed in the function plotter's language (expr.ts, from
	//              imge); a mistake is marked with what is wrong and where
	//   parameters every other name in them gets a slider with its range (from the preset, or
	//              -5..5) and its value to type
	// Writes WAVE and WAVE_TIME ($lib/stores/wave); the scene and the description follow.
	import { onMount } from 'svelte';
	import { WAVE, WAVE_COLORS, WAVE_TIME, fromPreset } from '$lib/stores/wave';
	import { compileWave } from '$lib/wave/curve';
	import { DEFAULT_PARAM, T_MAX, WAVES, type ParamSpec } from '$lib/wave/waves';

	const T_STEP = 0.01;
	const SPEED = 1; // units of t a second while playing
	// parameters shown by their usual symbol
	const SYMBOLS: Record<string, string> = { omega: 'ω', alpha: 'α', phi: 'φ', theta: 'θ' };

	const formulas = $derived(compileWave($WAVE.re, $WAVE.im));
	const names = $derived(formulas.ok ? formulas.params : []);
	// a preset is lit while the formulas are still its own
	const lit = $derived(WAVES.find((w) => w.re === $WAVE.re && w.im === $WAVE.im)?.id);

	// a name met for the first time gets the default range
	$effect(() => {
		const missing = names.filter((n) => !$WAVE.params[n]);
		if (missing.length)
			WAVE.update((s) => ({
				...s,
				params: {
					...s.params,
					...Object.fromEntries(missing.map((n) => [n, { ...DEFAULT_PARAM }]))
				}
			}));
	});

	const setFormula = (part: 're' | 'im', text: string) =>
		WAVE.update((s) => ({ ...s, [part]: text }));
	const setParam = (name: string, change: Partial<ParamSpec>) =>
		WAVE.update((s) => ({
			...s,
			params: { ...s.params, [name]: { ...(s.params[name] ?? DEFAULT_PARAM), ...change } }
		}));

	/** A typed number: kept within the range; a half-typed one ("", "-") waits. */
	function typedValue(name: string, text: string) {
		const v = Number(text.replace(',', '.'));
		if (text.trim() === '' || !Number.isFinite(v)) return;
		const p = $WAVE.params[name] ?? DEFAULT_PARAM;
		setParam(name, { value: Math.min(p.max, Math.max(p.min, v)) });
	}

	// play: t runs on and starts over at the end
	let playing = $state(false);
	onMount(() => {
		let frame = 0;
		let last = performance.now();
		function tick(now: number) {
			frame = requestAnimationFrame(tick);
			const dt = (now - last) / 1000;
			last = now;
			if (playing) WAVE_TIME.update((t) => (t + SPEED * dt) % T_MAX);
		}
		frame = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame);
	});
	const tText = $derived($WAVE_TIME.toFixed(2));
</script>

<div class="panel">
	<nav class="presets" aria-label="starting curves">
		{#each WAVES as w (w.id)}
			<button
				class="pixel-button"
				class:selected={lit === w.id}
				onclick={() => WAVE.set(fromPreset(w))}
			>
				{w.label}
			</button>
		{/each}
	</nav>

	<div class="time-bar">
		<button
			class="pixel-button"
			onclick={() => (playing = !playing)}
			aria-label={playing ? 'pause' : 'play'}
			title={playing ? 'pause' : `play: t runs from 0 to ${T_MAX} and over again`}
		>
			{playing ? '❚❚' : '▶'}
		</button>
		<input
			type="range"
			min="0"
			max={T_MAX}
			step={T_STEP}
			value={$WAVE_TIME}
			aria-label="time t"
			aria-valuetext="t = {tText}"
			oninput={(e) => WAVE_TIME.set(Number(e.currentTarget.value))}
		/>
		<span class="value">t = {tText}</span>
	</div>

	<div class="formulas">
		{#each [{ part: 're', name: 'Re(t)', color: WAVE_COLORS.re }, { part: 'im', name: 'Im(t)', color: WAVE_COLORS.im }] as f (f.part)}
			{@const part = f.part as 're' | 'im'}
			{@const error = !formulas.ok && formulas.part === part ? formulas.error : undefined}
			<label class="formula">
				<span class="name" style:color={f.color}>{f.name} =</span>
				<input
					type="text"
					spellcheck="false"
					class:invalid={!!error}
					value={$WAVE[part]}
					oninput={(e) => setFormula(part, e.currentTarget.value)}
				/>
			</label>
			{#if error}
				<span class="error">{error.message} (at {error.at + 1})</span>
			{/if}
		{/each}
	</div>

	{#if names.length}
		<div class="params">
			{#each names as n (n)}
				{@const p = $WAVE.params[n] ?? DEFAULT_PARAM}
				<div class="param">
					<span class="name">{SYMBOLS[n] ?? n}</span>
					<input
						type="range"
						min={p.min}
						max={p.max}
						step={p.step}
						value={p.value}
						aria-label="parameter {n}"
						oninput={(e) => setParam(n, { value: Number(e.currentTarget.value) })}
					/>
					<input
						class="number"
						type="number"
						min={p.min}
						max={p.max}
						step={p.step}
						value={Number(p.value.toFixed(3))}
						aria-label="{n}, typed"
						title="{n} ({p.min} to {p.max})"
						oninput={(e) => typedValue(n, e.currentTarget.value)}
					/>
				</div>
			{/each}
		</div>
	{/if}
</div>

<style>
	.panel {
		--track: color-mix(in srgb, currentColor 25%, transparent);
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	/* the switch: a dashed line under it, as on the transformations page */
	.presets {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
		padding-bottom: 1rem;
		border-bottom: 2px dashed var(--col-border, #626262);
	}

	.time-bar,
	.param {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}
	.time-bar {
		padding-bottom: 1rem;
		border-bottom: 2px dashed var(--col-border, #626262);
	}
	.value {
		font-variant-numeric: tabular-nums;
		min-width: 4.5em;
		font-size: 0.9rem;
	}

	.formulas {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.formula {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}
	.name {
		font-style: italic;
		min-width: 3.6em;
		white-space: nowrap;
	}
	input[type='text'],
	.number {
		all: unset;
		box-sizing: border-box;
		flex: 1 1 auto;
		min-width: 0;
		padding: 0.25rem 0.5rem;
		border: 1px solid color-mix(in srgb, currentColor 35%, transparent);
		font-family: monospace;
		font-size: 0.9rem;
	}
	input[type='text']:focus,
	.number:focus {
		border-color: currentColor;
	}
	input.invalid {
		border-color: #ff3e00;
	}
	.error {
		margin: -0.25rem 0 0 4.2em;
		font-size: 0.8rem;
		color: #ff3e00;
	}

	.params {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.param .name {
		min-width: 1.6em;
	}
	.number {
		flex: 0 0 5.5em;
	}

	/* the bar: a thin 1 px track and a square thumb, in the pixel style */
	input[type='range'] {
		flex: 1 1 auto;
		min-width: 4rem;
		margin: 0;
		height: 1.2rem;
		background: transparent;
		appearance: none;
		-webkit-appearance: none;
		cursor: pointer;
	}
	input[type='range']::-webkit-slider-runnable-track {
		height: 1px;
		background: var(--track);
	}
	input[type='range']::-moz-range-track {
		height: 1px;
		background: var(--track);
	}
	input[type='range']::-moz-range-progress {
		height: 1px;
		background: currentColor;
	}
	input[type='range']::-webkit-slider-thumb {
		-webkit-appearance: none;
		width: 0.7rem;
		height: 0.7rem;
		margin-top: calc(-0.35rem + 0.5px);
		border-radius: 0;
		background: currentColor;
	}
	input[type='range']::-moz-range-thumb {
		width: 0.7rem;
		height: 0.7rem;
		border: none;
		border-radius: 0;
		background: currentColor;
	}
	input[type='range']:focus-visible {
		outline: 1px dashed currentColor;
		outline-offset: 2px;
	}

	/* square, 1 px, like imge's pixel buttons */
	.pixel-button {
		all: unset;
		flex: 0 0 auto;
		padding: 0.25rem 0.8rem;
		border: 1px solid currentColor;
		font-size: 0.8rem;
		cursor: pointer;
		opacity: 0.55;
		user-select: none;
		white-space: nowrap;
	}
	.pixel-button:hover,
	.pixel-button:focus-visible {
		opacity: 0.85;
	}
	.pixel-button.selected {
		opacity: 1;
		background: color-mix(in srgb, currentColor 12%, transparent);
	}
</style>
