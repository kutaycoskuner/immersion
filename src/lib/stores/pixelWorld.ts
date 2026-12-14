// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// State of the pixel world page: its settings (PixelWorldSettings.svelte writes them, the scene
// reads them; a running day writes the hour back; what is hidden is kept in this browser) and its shader bench ($lib/pixel/bench).
import { browser } from '$app/environment';
import { writable } from 'svelte/store';
import { createBench } from '$lib/pixel/bench';
import { ITEMS, START, type WorldSettings } from '$lib/pixelworld/settings';
import { WORLD_SHADERS, WORLD_STAGES } from '$lib/pixelworld/stages';

const SHOW_KEY = 'immersion.pixelworld.show';

/** What was shown last time; everything without storage or with an unreadable entry. */
function storedShow(): WorldSettings['show'] {
	const show = { ...START.show };
	if (!browser) return show;
	try {
		const stored = JSON.parse(localStorage.getItem(SHOW_KEY) ?? '{}');
		for (const item of ITEMS) if (typeof stored?.[item] === 'boolean') show[item] = stored[item];
	} catch {
		// private window or a broken entry: start with everything
	}
	return show;
}

export const WORLD = writable<WorldSettings>({ ...START, show: storedShow() });

if (browser) {
	let last: WorldSettings['show'] | undefined;
	WORLD.subscribe(({ show }) => {
		if (show === last) return; // the hour changes every frame while a day runs
		last = show;
		try {
			localStorage.setItem(SHOW_KEY, JSON.stringify(show));
		} catch {
			// not kept, still hidden
		}
	});
}

export const WORLD_BENCH = createBench(WORLD_STAGES, WORLD_SHADERS);
