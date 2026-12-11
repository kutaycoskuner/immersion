<script lang="ts">
	// -----------------------------------------------------------------------------------------
	//   author          : Kutay Coskuner
	//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
	//   last update     : 2026-12-11
	//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
	//                     Check outputs before relying on them.
	// -----------------------------------------------------------------------------------------
	// Wave page (/wave): a point of the complex plane moving with time, z(t) = Re(t) + i Im(t),
	// drawn along the time axis with its three projections -- the base for the coming Euler and
	// Fourier pages. Laid out like the transformations and spaces pages: left, the panel
	// (WavePanel.svelte: presets, time bar, formulas, parameters) over the description
	// (WaveDescription.svelte); right, the viewport (WaveScene.svelte); the gap between them can
	// be dragged (SplitAreas.svelte). More: documentation/wave-page.md.
	import { onMount } from 'svelte';
	import SplitAreas from '$lib/components/SplitAreas.svelte';
	import Area from '$lib/components/Area.svelte';
	import WavePanel from '$lib/components/WavePanel.svelte';
	import WaveDescription from '$lib/components/WaveDescription.svelte';
	import WaveScene from '$lib/components/WaveScene.svelte';
	import { WAVE, WAVE_TIME } from '$lib/stores/wave';

	onMount(() => {
		// the areas fill the window; no page scroll behind them
		document.body.classList.add('no-scroll');
		return () => document.body.classList.remove('no-scroll');
	});
</script>

<main class="wave-page">
	<SplitAreas storageKey="immersion.wave-page.split" initial={0.38}>
		{#snippet first()}
			<div class="stack">
				<div class="panel-slot">
					<Area title="I. wave" scroll>
						<WavePanel />
					</Area>
				</div>
				<div class="description-slot">
					<Area title="II. description" scroll>
						<WaveDescription wave={$WAVE} t={$WAVE_TIME} />
					</Area>
				</div>
			</div>
		{/snippet}
		{#snippet second()}
			<Area title="III. viewport">
				<WaveScene />
			</Area>
		{/snippet}
	</SplitAreas>
</main>

<style>
	/* between the top navigation links and the bottom-left bar, as on the other pages */
	.wave-page {
		position: fixed;
		top: 2.5rem;
		bottom: 2.4rem;
		left: 1rem;
		right: 1rem;
		margin: 0;
		padding: 0;
	}

	/* the panel on top at its own height, the description takes the rest; the gap leaves room
	   for the description's title, which sits half above its frame */
	.stack {
		display: flex;
		flex-direction: column;
		gap: 1.1rem;
		width: 100%;
		height: 100%;
		min-height: 0;
	}
	.panel-slot {
		flex: 0 0 auto;
		max-height: 55%;
		display: flex;
	}
	.description-slot {
		flex: 1 1 0;
		min-height: 0;
		display: flex;
	}
</style>
