<script lang="ts">
	// -----------------------------------------------------------------------------------------
	//   author          : Kutay Coskuner
	//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
	//   last update     : 2026-12-12
	//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
	//                     Check outputs before relying on them.
	// -----------------------------------------------------------------------------------------
	// Pixel world page (/pixelworld): the picture over the whole window (PixelWorldScene.svelte),
	// the shader panel framed on the left (ShaderDock.svelte, as on the pixel shader page) and
	// the settings framed at the top right (PixelWorldSettings.svelte).
	import PixelWorldScene from '$lib/components/PixelWorldScene.svelte';
	import PixelWorldSettings from '$lib/components/PixelWorldSettings.svelte';
	import ShaderDock from '$lib/components/ShaderDock.svelte';
	import Area from '$lib/components/Area.svelte';
	import { WORLD_BENCH } from '$lib/stores/pixelWorld';
	import { onMount } from 'svelte';

	onMount(() => {
		// the picture fills the window; no page scroll behind it
		document.body.classList.add('no-scroll', 'over-picture');
		return () => document.body.classList.remove('no-scroll', 'over-picture');
	});
</script>

<main style="margin: 0; padding: 0; overflow: hidden;">
	<PixelWorldScene />
	<ShaderDock bench={WORLD_BENCH} storageKey="immersion.pixelworld.panel" />
	<div class="settings-slot">
		<Area title="world">
			<div class="settings-body"><PixelWorldSettings /></div>
		</Area>
	</div>
</main>

<style>
	/* the links and icons lie on the picture: an edge keeps them readable on snow */
	:global(body.over-picture) {
		text-shadow:
			0 0 1px var(--bg, #121212),
			0 0 2px var(--bg, #121212),
			0 0 2px var(--bg, #121212),
			0 0 3px var(--bg, #121212);
	}
	:global(body.over-picture .gizmo) {
		text-shadow: none;
	}
	:global(body.over-picture svg:not(.gizmo svg)) {
		filter: drop-shadow(0 0 1px var(--bg, #121212));
	}
	.settings-slot {
		position: fixed;
		top: 4.6rem;
		right: 1rem;
		width: min(19rem, 40vw);
		z-index: 10;
	}
	.settings-body {
		padding: 1.1rem 1rem 0.9rem;
	}
</style>
