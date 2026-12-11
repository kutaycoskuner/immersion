// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-11
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// State of the wave page: the two formulas (as typed), the parameters' values and ranges, the
// preset they came from, and the time t of the moving point. The panel (WavePanel.svelte)
// writes them, the scene (WaveScene.svelte) and the description read them. Kept in stores so
// leaving the page and coming back keeps them. What a preset is: $lib/wave/waves.
import { writable } from 'svelte/store';
import { DEFAULT_PARAM, WAVES, type ParamSpec, type WavePreset } from '$lib/wave/waves';

export interface WaveState {
	preset: string;
	re: string;
	im: string;
	/** Every parameter met so far, with its value and range (a formula edited back keeps it). */
	params: Record<string, ParamSpec>;
}

/** The state a preset starts from. */
export function fromPreset(preset: WavePreset): WaveState {
	return {
		preset: preset.id,
		re: preset.re,
		im: preset.im,
		params: structuredClone(preset.params)
	};
}

export const WAVE = writable<WaveState>(fromPreset(WAVES[0]));

/** The moving point's time, 0 .. T_MAX. */
export const WAVE_TIME = writable<number>(1);

/** The parameters' values only, for evaluating the formulas (missing ones: the default). */
export function paramValues(state: WaveState, names: string[]): Record<string, number> {
	return Object.fromEntries(names.map((n) => [n, (state.params[n] ?? DEFAULT_PARAM).value]));
}

// the curve and its projections: the same colour wherever they are drawn (scene, panel, formulas)
export const WAVE_COLORS = {
	curve: '#5aa874', // z(t) along t
	re: '#5b8bd6', // Re against t: the floor
	im: '#d6625b', // Im against t: the back wall
	plane: '#c2a06a', // Re against Im: the front plane, where t is left out
	point: '#f2f2f2'
};
