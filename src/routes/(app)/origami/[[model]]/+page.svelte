<script lang="ts">
	// -----------------------------------------------------------------------------------------
	//   author          : Kutay Coskuner
	//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
	//   last update     : 2026-12-01
	//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
	//                     Check outputs before relying on them.
	// -----------------------------------------------------------------------------------------
	// Origami page (/origami/<model>): a flat sheet folded into a finished piece, step by step.
	// One viewport over the whole window (OrigamiScene.svelte) with
	//   - top left: the bundled models as links ($lib/origami/models) and a hint that a
	//     model file can be dropped anywhere on the page
	//   - bottom left: the toolbar (face names, colours), as on the unfolding cube page
	//   - bottom centre: the step bar -- "▶ step" plays the next step and stops there, the
	//     buttons 0..n go to a step, the progress line (a tick per step) shows where the fold
	//     is and goes to the step nearest a click; the current step's label. Nothing is set
	//     by dragging: every change of step is played as an animation (forwards or back,
	//     through the steps in between), so a fold is never left half way between steps
	// A dropped .json file is checked (parseFoldModel) and shown instead of the bundled model;
	// a broken one lists its problems. A file of an older format version is brought up to the
	// current one first (foldVersions.ts); a note under the model links says so. Format:
	// documentation/origami-page.md.
	import { onMount, untrack } from 'svelte';
	import { base } from '$app/paths';
	import OrigamiScene from '$lib/components/OrigamiScene.svelte';
	import ToolBar, { type Tool } from '$lib/components/ToolBar.svelte';
	import IconText from '$lib/icons/icon-text.svelte';
	import IconColors from '$lib/icons/icon-colors.svelte';
	import { MODELS, bundledModel } from '$lib/origami/models';
	import { parseFoldModel, stepCount, type FoldModel } from '$lib/origami/foldFormat';

	let { data } = $props();

	const PLAY_SECONDS_PER_STEP = 1.5;
	const JUMP_SECONDS = 3; // the longest a jump over several steps takes

	let labels = $state(true);
	let colors = $state(true);
	let progress = $state(0); // where the fold is drawn: 0 flat .. steps finished
	let target = $state(0); // the step it is going to; progress follows it, animated
	const playing = $derived(progress !== target);
	let dropped = $state<{ file: string; model: FoldModel; from: number; notes: string[] }>();
	let problems = $state<{ file: string; errors: string[] }>();
	let dragging = $state(false);

	const bundled = $derived(parseFoldModel(bundledModel(data.id)?.data));
	const model = $derived(dropped?.model ?? (bundled.ok ? bundled.model : undefined));
	const steps = $derived(model ? stepCount(model) : 1);
	const stepNow = $derived(Math.min(steps, Math.max(1, Math.ceil(progress))));
	const stepText = $derived.by(() => {
		if (!model) return '';
		if (progress <= 0) return 'flat sheet';
		const label = model.steps[stepNow - 1]?.label;
		const done = progress >= steps ? ' · finished' : '';
		return `step ${stepNow} of ${steps}${label ? ` · ${label}` : ''}${done}`;
	});

	// another bundled model (a link): start it flat, forget a dropped file
	$effect(() => {
		void data.id;
		dropped = undefined;
		problems = undefined;
		progress = target = 0;
	});

	// face names help on a solid (each face is one wall); on paper folded flat the pieces are
	// cut and stacked, and their names only overlap -- so a model with flat folds starts
	// without them (the toolbar still turns them on)
	$effect(() => {
		if (model) labels = !model.folds.some((f) => f.type === 'flat');
	});

	const tools = $derived<Tool[]>([
		{
			id: 'labels',
			label: 'face names on / off',
			icon: IconText,
			active: labels,
			onclick: () => (labels = !labels)
		},
		{
			id: 'colors',
			label: 'random colours on / off',
			icon: IconColors,
			active: colors,
			onclick: () => (colors = !colors)
		}
	]);

	/** Goes to step k, animated from where the fold is now (a new goal while moving turns
	 *  it around from there). */
	function goTo(k: number) {
		target = Math.min(steps, Math.max(0, Math.round(k)));
	}

	// play: one step at a time -- to the next step, then it stops; at the end it starts over
	// from the flat sheet. Pressed while moving: it stops where it is (pause)
	function togglePlay() {
		if (playing) return void (target = progress);
		if (progress >= steps) progress = target = 0;
		goTo(Math.floor(progress) + 1);
	}

	// progress moves to target: a step takes PLAY_SECONDS_PER_STEP, a jump over several steps
	// at most JUMP_SECONDS, always through the steps in between, in their order
	$effect(() => {
		const goal = target;
		const start = untrack(() => progress);
		if (start === goal) return;
		const speed = Math.max(1 / PLAY_SECONDS_PER_STEP, Math.abs(goal - start) / JUMP_SECONDS);
		let last = performance.now();
		let frame = requestAnimationFrame(function tick(now) {
			const by = (speed * (now - last)) / 1000;
			last = now;
			progress = goal > progress ? Math.min(goal, progress + by) : Math.max(goal, progress - by);
			if (progress !== goal) frame = requestAnimationFrame(tick);
		});
		return () => cancelAnimationFrame(frame);
	});

	/** A click on the progress line: the step nearest to it. */
	function onLineClick(event: MouseEvent) {
		const line = (event.currentTarget as HTMLElement).querySelector('.line')!;
		const rect = line.getBoundingClientRect();
		const share = (event.clientX - rect.left) / Math.max(1, rect.width);
		goTo(share * steps);
	}
	const stops = $derived(Array.from({ length: steps + 1 }, (_, k) => k));

	// drag and drop a model file anywhere on the page
	function onDragOver(event: DragEvent) {
		event.preventDefault();
		dragging = true;
	}
	async function onDrop(event: DragEvent) {
		event.preventDefault();
		dragging = false;
		const file = event.dataTransfer?.files[0];
		if (!file) return;
		let parsed: unknown;
		try {
			parsed = JSON.parse(await file.text());
		} catch (e) {
			problems = { file: file.name, errors: [`not valid JSON: ${(e as Error).message}`] };
			return;
		}
		const result = parseFoldModel(parsed);
		if (!result.ok) {
			problems = { file: file.name, errors: result.errors };
			return;
		}
		problems = undefined;
		dropped = { file: file.name, model: result.model, from: result.from, notes: result.notes };
		progress = target = 0;
	}

	onMount(() => {
		// the viewport fills the window; no page scroll behind it
		document.body.classList.add('no-scroll');
		return () => document.body.classList.remove('no-scroll');
	});
</script>

<main
	class="origami-page"
	class:dragging
	ondragover={onDragOver}
	ondragleave={() => (dragging = false)}
	ondrop={onDrop}
	aria-label="origami: fold a flat sheet into a piece; drop a model file (.json) to load it"
>
	{#if model}
		<OrigamiScene {model} {progress} {labels} {colors}>
			<nav class="models" aria-label="fold models">
				{#each MODELS as m (m.id)}
					<a
						class="pixel-button"
						class:selected={!dropped && m.id === data.id}
						href="{base}/origami/{m.id}"
						aria-current={!dropped && m.id === data.id ? 'page' : undefined}
						data-sveltekit-noscroll
					>
						{m.id}
					</a>
				{/each}
				{#if dropped}<span class="pixel-button selected" title="dropped file">{dropped.file}</span
					>{/if}
				<span class="hint">or drop a model file (.json) on the page</span>
				{#if dropped?.notes.length}
					<span class="hint upgraded" title={dropped.notes.join('\n')}>
						version {dropped.from} file, read as version {model.version}
					</span>
				{/if}
			</nav>

			<ToolBar {tools} label="sheet display" />

			<div class="step-bar">
				<button
					class="pixel-button"
					onclick={togglePlay}
					aria-label={playing ? 'pause' : 'play the next step'}
					title={playing ? 'pause' : 'play the next step'}
				>
					{playing ? '❚❚' : '▶ step'}
				</button>
				<!-- jump to a step: 0 is the flat sheet, the last the finished piece -->
				<div class="stops" role="group" aria-label="steps">
					{#each stops as k (k)}
						<button
							class="pixel-button stop"
							class:selected={target === k}
							title={k === 0
								? 'flat sheet'
								: (model.steps[k - 1]?.label ?? `step ${k}`)}
							onclick={() => goTo(k)}
						>
							{k}
						</button>
					{/each}
				</div>
				<!-- the progress line with a tick at every step: shows where the fold is, a click
				     goes to the nearest step (played); no dragging -->
				<button
					class="track"
					style="--steps: {steps}; --done: {progress / steps}"
					onclick={onLineClick}
					aria-label="fold progress: {stepText}; click to go to the nearest step"
					title="click to go to the nearest step"
				>
					<span class="line"><span class="fill"></span><span class="thumb"></span></span>
				</button>
				<span class="step-text">{stepText}</span>
			</div>
		</OrigamiScene>
	{/if}

	{#if problems || (!bundled.ok && !dropped)}
		{@const list = problems ?? {
			file: `${data.id}.json`,
			errors: bundled.ok ? [] : bundled.errors
		}}
		<aside class="problems" role="alert">
			<strong>{list.file} can't be folded:</strong>
			<ul>
				{#each list.errors as error, i (i)}<li>{error}</li>{/each}
			</ul>
			{#if problems}<button class="pixel-button" onclick={() => (problems = undefined)}
					>close</button
				>{/if}
		</aside>
	{/if}

	{#if dragging}<div class="drop-hint">drop the model file (.json)</div>{/if}
</main>

<style>
	/* the whole window; the top navigation and the bottom-left bar float over it */
	.origami-page {
		position: fixed;
		inset: 0;
		margin: 0;
		padding: 0;
	}

	.models {
		position: absolute;
		top: 2.2rem;
		left: 1rem;
		z-index: 10;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}
	.hint {
		font-size: 0.75rem;
		opacity: 0.5;
	}

	.step-bar {
		position: absolute;
		left: 50%;
		bottom: 2.8rem; /* above the bottom-left bar's version line */
		transform: translateX(-50%);
		z-index: 10;
		width: min(52rem, calc(100% - 20rem)); /* clear of the toolbar and the gizmo */
		display: flex;
		align-items: center;
		gap: 0.75rem;
		--track: color-mix(in srgb, currentColor 25%, transparent);
	}
	/* the step's label on its own line above the bar: its length changes with every step,
	   and beside the line it would resize the line (its ticks would move under the cursor) */
	.step-text {
		position: absolute;
		left: 0;
		right: 0;
		bottom: calc(100% + 0.4rem);
		text-align: center;
		font-size: 0.8rem;
		opacity: 0.85;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.stops {
		display: flex;
		gap: 2px;
	}
	.pixel-button.stop {
		padding: 0.25rem 0.5rem;
	}

	/* the line's box: a short tick at every step (the thumb's centre travels between half a
	   thumb from each end, so the ticks do too); the last tick is drawn separately */
	.track {
		all: unset;
		box-sizing: border-box;
		position: relative;
		flex: 1 1 8rem;
		min-width: 6rem;
		display: flex;
		align-items: center;
	}
	.track::before,
	.track::after {
		content: '';
		position: absolute;
		top: 50%;
		height: 0.6rem;
		transform: translateY(-50%);
		pointer-events: none;
		opacity: 0.5;
	}
	.track::before {
		left: 0.35rem;
		right: 0.35rem;
		background: repeating-linear-gradient(
			to right,
			currentColor 0 1px,
			transparent 1px calc(100% / var(--steps))
		);
	}
	.track::after {
		right: 0.35rem;
		width: 1px;
		background: currentColor;
	}

	/* the line: a thin 1 px track, the part done in full colour, a square thumb at the fold */
	.track {
		cursor: pointer;
		height: 1.2rem;
	}
	.line {
		position: absolute;
		left: 0.35rem;
		right: 0.35rem;
		top: 50%;
		height: 1px;
		background: var(--track);
	}
	.fill {
		position: absolute;
		left: 0;
		top: 0;
		height: 1px;
		width: calc(var(--done) * 100%);
		background: currentColor;
	}
	.thumb {
		position: absolute;
		top: 0;
		left: calc(var(--done) * 100%);
		width: 0.7rem;
		height: 0.7rem;
		transform: translate(-50%, -50%);
		background: currentColor;
	}
	.track:focus-visible {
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
		background: var(--bg, #121212);
	}
	.pixel-button:hover,
	.pixel-button:focus-visible {
		opacity: 0.85;
	}
	.pixel-button.selected {
		opacity: 1;
		background: color-mix(in srgb, currentColor 12%, var(--bg, #121212));
	}

	.problems {
		position: absolute;
		top: 5rem;
		left: 50%;
		transform: translateX(-50%);
		z-index: 30;
		max-width: min(40rem, calc(100% - 2rem));
		max-height: 60%;
		overflow: auto;
		padding: 1rem 1.2rem;
		background: var(--bg, #121212);
		border: 1px solid #ff3e00;
		font-size: 0.85rem;
	}
	.problems ul {
		margin: 0.5rem 0 0.8rem;
		padding-left: 1.2rem;
	}

	.drop-hint {
		position: absolute;
		inset: 1rem;
		z-index: 40;
		display: grid;
		place-items: center;
		border: 2px dashed currentColor;
		background: color-mix(in srgb, var(--bg, #121212) 70%, transparent);
		font-size: 1rem;
		pointer-events: none;
	}
</style>
