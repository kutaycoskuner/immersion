<script lang="ts">
	// -----------------------------------------------------------------------------------------
	//   author          : Kutay Coskuner
	//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
	//   last update     : 2026-12-13
	//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
	//                     Check outputs before relying on them.
	// -----------------------------------------------------------------------------------------
	// Settings of the pixel world page: the weathers ($lib/pixelworld/weather), the hour with a play button (the day runs), what the
	// lamp does, which items are shown, and the sliders of $lib/pixelworld/settings. Writes WORLD
	// ($lib/stores/pixelWorld); the scene reads it every frame.
	import { WORLD } from '$lib/stores/pixelWorld';
	import { CAMERA_HELP } from '$lib/viewGizmo/pseudoIsometric';
	import { WEATHERS } from '$lib/pixelworld/weather';
	import { ITEMS, LAMP_MODES, SLIDERS, START, type Slider } from '$lib/pixelworld/settings';

	const set = (key: Slider['key'], value: number) => WORLD.update((w) => ({ ...w, [key]: value }));
</script>

<div class="settings">
	<div class="row weathers">
		{#each WEATHERS as w (w.id)}
			<button
				class="pixel-button"
				class:selected={$WORLD.weather === w.id}
				title={w.note}
				onclick={() =>
					WORLD.update((all) => ({ ...all, weather: w.id, clouds: w.clouds, wind: w.wind }))}
			>
				{w.id}
			</button>
		{/each}
	</div>
	{#each SLIDERS as s (s.key)}
		<label class="row" title={s.note}>
			<span class="name">{s.label}</span>
			<input
				type="range"
				min={s.min}
				max={s.max}
				step={s.step}
				value={$WORLD[s.key]}
				aria-valuetext={s.show($WORLD[s.key])}
				oninput={(e) => set(s.key, Number(e.currentTarget.value))}
			/>
			<span class="value">{s.show($WORLD[s.key])}</span>
		</label>
	{/each}

	<div class="row">
		<span class="name">lamp is</span>
		{#each LAMP_MODES as mode (mode.id)}
			<button
				class="pixel-button"
				class:selected={$WORLD.lamp === mode.id}
				title={mode.note}
				onclick={() => WORLD.update((w) => ({ ...w, lamp: mode.id }))}
			>
				{mode.id}
			</button>
		{/each}
	</div>
	<div class="row">
		<span class="name">show</span>
		{#each ITEMS as item (item)}
			<button
				class="pixel-button"
				class:selected={$WORLD.show[item]}
				aria-pressed={$WORLD.show[item]}
				title="{$WORLD.show[item] ? 'hide' : 'show'} the {item}"
				onclick={() => WORLD.update((w) => ({ ...w, show: { ...w.show, [item]: !w.show[item] } }))}
			>
				{item}
			</button>
		{/each}
	</div>
	<div class="row">
		<span class="name">day</span>
		<button
			class="pixel-button"
			class:selected={$WORLD.dayRuns}
			title="lets the hour run: a day in 30 seconds"
			onclick={() => WORLD.update((w) => ({ ...w, dayRuns: !w.dayRuns }))}
		>
			{$WORLD.dayRuns ? '❚❚ runs' : '▶ run'}
		</button>
		<button
			class="pixel-button"
			title="all settings as at the start"
			onclick={() => WORLD.set({ ...START })}
		>
			reset
		</button>
	</div>
	<p class="credit">{CAMERA_HELP}</p>
	<p class="credit">
		inspired by <a href="https://www.youtube.com/@t3ssel8r" target="_blank" rel="noreferrer"
			>t3ssel8r</a
		>'s awesome work
	</p>
</div>

<style>
	.credit {
		margin: 0.4rem 0 0;
		font-size: 0.75rem;
		opacity: 0.7;
	}
	.settings {
		--track: color-mix(in srgb, currentColor 25%, transparent);
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		font-size: 0.8rem;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.weathers {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		margin-bottom: 0.3rem;
		text-align: center;
	}
	.name {
		flex: 0 0 4em;
		opacity: 0.7;
	}
	.value {
		flex: 0 0 3.6em;
		text-align: right;
		font-variant-numeric: tabular-nums;
	}

	/* the bar: a thin 1 px track and a square thumb, as on the wave page */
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
		padding: 0.2rem 0.7rem;
		border: 1px solid currentColor;
		font-size: 0.78rem;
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
