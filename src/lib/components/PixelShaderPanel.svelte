<script lang="ts">
	// -----------------------------------------------------------------------------------------
	//   author          : Kutay Coskuner
	//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
	//   last update     : 2026-12-11
	//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
	//                     Check outputs before relying on them.
	// -----------------------------------------------------------------------------------------
	// Panel of the pixel shader page, beside the picture:
	//   stage   what the final pass shows: the finished picture, or one of the passes' textures
	//           (colour, normals, object depth, scene depth), or the outlines alone
	//   shader  which fragment shader to edit: the final pass, the objects, the ground, the grass
	//   editor  its GLSL source, syntax-highlighted ($lib/pixel/glslHighlight: the coloured text
	//           is drawn behind a transparent textarea, scrolled with it, so typing stays a
	//           plain textarea); a pause in typing applies it to the running scene, where it is
	//           compiled -- an error shows here (lines counted in this text, its line marked)
	//           and the last working source keeps drawing; Tab inserts a tab; reset goes back
	//           to the original
	// Writes PIXEL_STAGE and SHADER_SOURCES, reads SHADER_ERRORS ($lib/stores/pixelShader); the
	// lists are $lib/pixel/stages.
	import { onDestroy } from 'svelte';
	import { EDITABLE_SHADERS, ORIGINAL_SOURCES, STAGES } from '$lib/pixel/stages';
	import { PIXEL_STAGE, SHADER_ERRORS, SHADER_SOURCES } from '$lib/stores/pixelShader';
	import { errorLine, highlightGlsl } from '$lib/pixel/glslHighlight';

	const APPLY_AFTER_MS = 400; // a pause in typing this long applies the source

	let shader = $state(EDITABLE_SHADERS[0].id);
	// the text being typed; follows the store when another shader is picked or reset
	let text = $state($SHADER_SOURCES[EDITABLE_SHADERS[0].id]);
	const stage = $derived(STAGES.find((s) => s.id === $PIXEL_STAGE) ?? STAGES[0]);
	const error = $derived($SHADER_ERRORS[shader] ?? null);
	const changed = $derived($SHADER_SOURCES[shader] !== ORIGINAL_SOURCES[shader]);
	// the coloured copy behind the textarea; a trailing newline keeps its last line as tall
	const highlighted = $derived(highlightGlsl(text) + '\n');
	const markedLine = $derived(errorLine(error));
	// the coloured copy follows the textarea's scrolling
	let scroll = $state({ top: 0, left: 0 });

	let timer: ReturnType<typeof setTimeout> | undefined;
	function apply(id: string, source: string) {
		SHADER_SOURCES.update((all) => ({ ...all, [id]: source }));
	}
	function typed(value: string) {
		text = value;
		clearTimeout(timer);
		const id = shader;
		timer = setTimeout(() => apply(id, value), APPLY_AFTER_MS);
	}
	function pick(id: string) {
		clearTimeout(timer);
		if (text !== $SHADER_SOURCES[shader]) apply(shader, text); // keep what was typed
		shader = id;
		text = $SHADER_SOURCES[id];
	}
	function reset() {
		clearTimeout(timer);
		text = ORIGINAL_SOURCES[shader];
		apply(shader, text);
	}
	/** Tab inserts a tab instead of leaving the editor. */
	function onKeydown(event: KeyboardEvent) {
		if (event.key !== 'Tab' || event.shiftKey) return;
		event.preventDefault();
		const area = event.currentTarget as HTMLTextAreaElement;
		const [start, end] = [area.selectionStart, area.selectionEnd];
		const value = text.slice(0, start) + '\t' + text.slice(end);
		typed(value);
		requestAnimationFrame(() => area.setSelectionRange(start + 1, start + 1));
	}
	onDestroy(() => {
		clearTimeout(timer);
		if (text !== $SHADER_SOURCES[shader]) apply(shader, text);
	});
</script>

<div class="panel">
	<div class="row">
		<span class="label">stage</span>
		<nav class="buttons" aria-label="what the final pass shows">
			{#each STAGES as s (s.id)}
				<button
					class="pixel-button"
					class:selected={s.id === $PIXEL_STAGE}
					title={s.note}
					onclick={() => PIXEL_STAGE.set(s.id)}
				>
					{s.label}
				</button>
			{/each}
		</nav>
	</div>
	<p class="note">{stage.note}</p>

	<div class="row">
		<span class="label">shader</span>
		<nav class="buttons" aria-label="which shader to edit">
			{#each EDITABLE_SHADERS as s (s.id)}
				<button class="pixel-button" class:selected={s.id === shader} onclick={() => pick(s.id)}>
					{s.label}{$SHADER_SOURCES[s.id] !== ORIGINAL_SOURCES[s.id] ? ' *' : ''}
				</button>
			{/each}
		</nav>
	</div>

	<div class="code" class:invalid={!!error}>
		<!-- the coloured text, behind; moved with the textarea's scrolling -->
		<div class="behind" aria-hidden="true">
			<div class="layer" style:transform="translate({-scroll.left}px, {-scroll.top}px)">
				{#if markedLine}<div class="marked" style:top="{(markedLine - 1) * 1.45}em"></div>{/if}
				<pre class="highlight">{@html highlighted}</pre>
			</div>
		</div>
		<textarea
			class="editor"
			spellcheck="false"
			aria-label="fragment shader source"
			value={text}
			oninput={(e) => typed(e.currentTarget.value)}
			onkeydown={onKeydown}
			onscroll={(e) =>
				(scroll = { top: e.currentTarget.scrollTop, left: e.currentTarget.scrollLeft })}
		></textarea>
	</div>

	<div class="status">
		{#if error}
			<pre class="error">{error}</pre>
			<span class="hint">the last working version keeps drawing</span>
		{:else}
			<span class="hint">applied live; a pause in typing compiles it</span>
		{/if}
		<button class="pixel-button" disabled={!changed} onclick={reset} title="back to the original">
			reset
		</button>
	</div>
</div>

<style>
	.panel {
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
		height: 100%;
		min-height: 0;
	}
	.row {
		display: flex;
		align-items: flex-start;
		gap: 0.6rem;
	}
	.label {
		flex: 0 0 3.5em;
		padding-top: 0.25rem;
		font-size: 0.8rem;
		opacity: 0.7;
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.note {
		margin: -0.2rem 0 0.4rem 4.1rem;
		font-size: 0.75rem;
		opacity: 0.6;
	}

	/* the editor: a transparent textarea over its coloured copy; both share every measure
	   (font, size, line height, padding, tabs), so each character sits on its copy */
	.code {
		--pad: 0.6rem;
		position: relative;
		flex: 1 1 auto;
		min-height: 12rem;
		background: color-mix(in srgb, currentColor 4%, var(--bg, #121212));
		border: 1px solid color-mix(in srgb, currentColor 30%, transparent);
		font-family: monospace;
		font-size: 0.78rem;
		line-height: 1.45;
		tab-size: 4;
		/* the token colours: readable on the dark and the light page */
		--tok-comment: color-mix(in srgb, currentColor 45%, transparent);
		--tok-preprocessor: #4fa86e;
		--tok-number: #d0784c;
		--tok-keyword: #b46ae0;
		--tok-type: #3d9fd6;
		--tok-qualifier: #c9559a;
		--tok-builtin: #c99a2e;
		--tok-uniform: #d65f5f;
		--tok-varying: #2fa8a0;
	}
	.code:focus-within {
		border-color: color-mix(in srgb, currentColor 60%, transparent);
	}
	.code.invalid {
		border-color: #ff3e00;
	}
	.behind {
		position: absolute;
		inset: 0;
		overflow: hidden;
		pointer-events: none;
	}
	.layer {
		position: absolute;
		top: var(--pad);
		left: var(--pad);
	}
	.highlight {
		margin: 0;
		font: inherit;
		white-space: pre;
	}
	/* the line the compiler points at */
	.marked {
		position: absolute;
		left: calc(-1 * var(--pad));
		width: 400em;
		height: 1.45em;
		background: color-mix(in srgb, #ff3e00 22%, transparent);
	}
	.editor {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		box-sizing: border-box;
		margin: 0;
		padding: var(--pad);
		resize: none;
		border: none;
		outline: none;
		background: transparent;
		/* the text itself is invisible: its coloured copy shows through; the caret and the
		   selection stay visible */
		color: transparent;
		caret-color: var(--col, #ebf4f1);
		font: inherit;
		line-height: inherit;
		tab-size: inherit;
		white-space: pre;
		overflow: auto;
	}
	.editor::selection {
		background: color-mix(in srgb, var(--col, #ebf4f1) 25%, transparent);
	}
	.highlight :global(.tok-comment) {
		color: var(--tok-comment);
		font-style: italic;
	}
	.highlight :global(.tok-preprocessor) {
		color: var(--tok-preprocessor);
	}
	.highlight :global(.tok-number) {
		color: var(--tok-number);
	}
	.highlight :global(.tok-keyword) {
		color: var(--tok-keyword);
	}
	.highlight :global(.tok-type) {
		color: var(--tok-type);
	}
	.highlight :global(.tok-qualifier) {
		color: var(--tok-qualifier);
	}
	.highlight :global(.tok-builtin) {
		color: var(--tok-builtin);
	}
	.highlight :global(.tok-uniform) {
		color: var(--tok-uniform);
	}
	.highlight :global(.tok-varying) {
		color: var(--tok-varying);
	}

	.status {
		display: flex;
		align-items: flex-start;
		gap: 0.75rem;
		flex-wrap: wrap;
	}
	.error {
		flex: 1 1 100%;
		margin: 0;
		max-height: 7rem;
		overflow: auto;
		padding: 0.4rem 0.5rem;
		border: 1px solid #ff3e00;
		color: #ff3e00;
		font-size: 0.75rem;
		white-space: pre-wrap;
	}
	.hint {
		flex: 1 1 auto;
		font-size: 0.75rem;
		opacity: 0.6;
		padding-top: 0.25rem;
	}

	/* square, 1 px, like imge's pixel buttons */
	.pixel-button {
		all: unset;
		flex: 0 0 auto;
		padding: 0.2rem 0.7rem;
		border: 1px solid currentColor;
		font-size: 0.78rem;
		cursor: pointer;
		opacity: 0.55;
		user-select: none;
		white-space: nowrap;
	}
	.pixel-button:hover:not(:disabled),
	.pixel-button:focus-visible {
		opacity: 0.85;
	}
	.pixel-button.selected {
		opacity: 1;
		background: color-mix(in srgb, currentColor 12%, transparent);
	}
	.pixel-button:disabled {
		opacity: 0.25;
		cursor: default;
	}
</style>
