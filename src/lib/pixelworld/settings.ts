// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The pixel world's settings, as data: the sliders the panel (PixelWorldSettings.svelte) shows
// and the scene (PixelWorldScene.svelte) reads each frame. A new one is an entry here, its
// start value in START, and its use in the scene.
import { clockText } from './sun';
import { weatherOf, type WeatherId } from './weather';

export type LampMode = 'off' | 'circle' | 'pointer';

/** What can be shown or hidden; quads: the squares some of the tufts are drawn on. */
export type Item = 'stones' | 'flowers' | 'quads';
export const ITEMS: Item[] = ['stones', 'flowers', 'quads'];

export interface WorldSettings {
	show: Record<Item, boolean>;
	weather: WeatherId; // picking one also sets clouds and wind
	hour: number; // 0..24
	dayRuns: boolean; // the hour runs on by itself
	lamp: LampMode;
	lampStrength: number;
	clouds: number; // 0..1, how much of the sky they take
	wind: number; // 0..1
	pixel: number; // screen pixels per picture pixel
	grass: number; // a tuft's square, in picture pixels; even, so its foot is on a whole one
	blade: number; // how thick the blades are, 1 as sketched
}

export const START: WorldSettings = {
	show: { stones: true, flowers: true, quads: false },
	weather: 'sunny',
	hour: 15.5,
	dayRuns: false,
	lamp: 'circle',
	lampStrength: 0.8,
	clouds: weatherOf('sunny').clouds,
	wind: weatherOf('sunny').wind,
	pixel: 4,
	grass: 40,
	blade: 0.7
};

export const HOURS_PER_SECOND = 0.8; // while the day runs: 30 s a day

type NumberKey = {
	[K in keyof WorldSettings]: WorldSettings[K] extends number ? K : never;
}[keyof WorldSettings];

export interface Slider {
	key: NumberKey;
	label: string;
	min: number;
	max: number;
	step: number;
	show: (value: number) => string;
	note: string;
}

const percent = (v: number) => `${Math.round(v * 100)} %`;

export const SLIDERS: Slider[] = [
	{
		key: 'hour',
		label: 'hour',
		min: 0,
		max: 24,
		step: 0.05,
		show: clockText,
		note: 'the sun from 6 to 18, the moon at night'
	},
	{
		key: 'lampStrength',
		label: 'lamp',
		min: 0,
		max: 1.5,
		step: 0.01,
		show: percent,
		note: 'how strong the lamp is'
	},
	{
		key: 'clouds',
		label: 'clouds',
		min: 0,
		max: 1,
		step: 0.01,
		show: percent,
		note: 'their shadows drift over the field'
	},
	{
		key: 'wind',
		label: 'wind',
		min: 0,
		max: 1,
		step: 0.01,
		show: percent,
		note: 'bends the grass in whole pixels, in gusts'
	},
	{
		key: 'pixel',
		label: 'pixel',
		min: 1,
		max: 8,
		step: 1,
		show: (v) => `${v} px`,
		note: 'screen pixels per picture pixel'
	},
	{
		key: 'grass',
		label: 'grass',
		min: 24,
		max: 96,
		step: 2,
		show: (v) => `${v} px`,
		note: 'the square a tuft is drawn on, in picture pixels; its tallest blade takes under half'
	},
	{
		key: 'blade',
		label: 'blade',
		min: 0.3,
		max: 1.5,
		step: 0.05,
		show: percent,
		note: 'how thick the blades are'
	}
];

export const LAMP_MODES: { id: LampMode; note: string }[] = [
	{ id: 'off', note: 'only the sun or the moon' },
	{ id: 'circle', note: 'the lamp circles over the field' },
	{ id: 'pointer', note: 'the lamp follows the mouse' }
];
