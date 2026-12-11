<script lang="ts">
	// -----------------------------------------------------------------------------------------
	//   author          : Kutay Coskuner
	//   ai-contributors : unknown (before 2026-12-11), Claude Opus 5.5 (claude-opus-5-5)
	//   last update     : 2026-12-11
	//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
	//                     Check outputs before relying on them.
	// -----------------------------------------------------------------------------------------
	// Pixel shader page (/pixel): the picture over the whole window (ThreePixelShader.svelte)
	// and, framed on the left, the shader panel (PixelShaderPanel.svelte): the stage the final
	// pass shows and the fragment shaders, edited live. "shader" hides or shows the panel (kept
	// in this browser).
	import ThreePixelShader from '$lib/components/ThreePixelShader.svelte';
	import PixelShaderPanel from '$lib/components/PixelShaderPanel.svelte';
	import Area from '$lib/components/Area.svelte';
	import { onMount } from 'svelte';

	const PANEL_KEY = 'immersion.pixel.panel';
	let panel = $state(true);

	onMount(() => {
		// the picture fills the window; no page scroll behind it
		document.body.classList.add('no-scroll');
		try {
			panel = localStorage.getItem(PANEL_KEY) !== 'hidden';
		} catch {
			// no storage (private window): the panel starts shown
		}
		return () => document.body.classList.remove('no-scroll');
	});

	function toggle() {
		panel = !panel;
		try {
			localStorage.setItem(PANEL_KEY, panel ? 'shown' : 'hidden');
		} catch {
			// not kept, still toggled
		}
	}
</script>

<main style="margin: 0; padding: 0; overflow: hidden;">
	<ThreePixelShader />
	<button class="pixel-button toggle" class:selected={panel} onclick={toggle}>
		{panel ? '◂ shader' : 'shader ▸'}
	</button>
	{#if panel}
		<div class="panel-slot">
			<Area title="shader">
				<div class="panel-body"><PixelShaderPanel /></div>
			</Area>
		</div>
	{/if}
</main>

<style>
	/* framed on the left, between the top links and the bottom-left bar; the gizmo (bottom
	   right) stays free */
	.panel-slot {
		position: fixed;
		top: 4.6rem;
		bottom: 3.2rem;
		left: 1rem;
		width: min(36rem, 44vw);
		display: flex;
		z-index: 10;
	}
	.panel-body {
		position: absolute;
		inset: 1.2rem 1rem 1rem;
		display: flex;
		flex-direction: column;
	}
	.toggle {
		position: fixed;
		top: 2.4rem;
		left: 1rem;
		z-index: 11;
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
		background: var(--bg, #121212);
	}
	.pixel-button:hover,
	.pixel-button:focus-visible {
		opacity: 0.85;
	}
	.pixel-button.selected {
		opacity: 1;
	}
</style>
