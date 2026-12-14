<script lang="ts">
	// -----------------------------------------------------------------------------------------
	//   author          : Kutay Coskuner
	//   ai-contributors : unknown (before 2026-12-11), Claude Opus 5.5 (claude-opus-5-5)
	//   last update     : 2026-12-12
	//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
	//                     Check outputs before relying on them.
	// -----------------------------------------------------------------------------------------
	// Pixel shader page (/pixel): the picture over the whole window (ThreePixelShader.svelte)
	// and, framed on the left, the shader panel (ShaderDock.svelte): the stage the final pass
	// shows and the fragment shaders, edited live.
	import ThreePixelShader from '$lib/components/ThreePixelShader.svelte';
	import ShaderDock from '$lib/components/ShaderDock.svelte';
	import { PIXEL_BENCH } from '$lib/stores/pixelShader';
	import { onMount } from 'svelte';

	onMount(() => {
		// the picture fills the window; no page scroll behind it
		document.body.classList.add('no-scroll');
		return () => document.body.classList.remove('no-scroll');
	});
</script>

<main style="margin: 0; padding: 0; overflow: hidden;">
	<ThreePixelShader />
	<ShaderDock bench={PIXEL_BENCH} storageKey="immersion.pixel.panel" />
</main>
