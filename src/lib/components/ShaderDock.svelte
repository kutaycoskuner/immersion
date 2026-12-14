<script lang="ts">
	// -----------------------------------------------------------------------------------------
	//   author          : Kutay Coskuner
	//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
	//   last update     : 2026-12-12
	//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
	//                     Check outputs before relying on them.
	// -----------------------------------------------------------------------------------------
	// The shader panel (PixelShaderPanel.svelte) framed at the left of a full-window picture,
	// with its button: "shader" hides or shows it, kept in this browser under `storageKey`.
	// Used by the pixel shader and the pixel world page.
	import PixelShaderPanel from '$lib/components/PixelShaderPanel.svelte';
	import Area from '$lib/components/Area.svelte';
	import type { ShaderBench } from '$lib/pixel/bench';
	import { onMount } from 'svelte';

	let { bench, storageKey }: { bench: ShaderBench; storageKey: string } = $props();
	let panel = $state(true);

	onMount(() => {
		try {
			panel = localStorage.getItem(storageKey) !== 'hidden';
		} catch {
			// no storage (private window): the panel starts shown
		}
	});

	function toggle() {
		panel = !panel;
		try {
			localStorage.setItem(storageKey, panel ? 'shown' : 'hidden');
		} catch {
			// not kept, still toggled
		}
	}
</script>

<button class="pixel-button toggle" class:selected={panel} onclick={toggle}>
	{panel ? '◂ shader' : 'shader ▸'}
</button>
{#if panel}
	<div class="panel-slot">
		<Area title="shader">
			<div class="panel-body"><PixelShaderPanel {bench} /></div>
		</Area>
	</div>
{/if}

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
	.pixel-button.toggle {
		position: fixed;
		top: 2rem;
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
