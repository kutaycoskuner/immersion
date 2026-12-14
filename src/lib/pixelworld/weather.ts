// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The pixel world's weathers, as data, and how one turns into another. Picking one
// (PixelWorldSettings.svelte) also sets the clouds and wind sliders, which can be moved from
// there. The scene keeps one `Sky` and eases it towards the picked weather every frame, so the
// rain starts drop by drop and snow stays a while. No three.js, no GPU: pure values.
// A new weather is an entry in WEATHERS.
import type { Rgb } from './sun';

/** Where the wind blows to on the ground (x, z), length 1: to the right in the starting view. */
export const WIND_DIRECTION: [number, number] = [0.8, -0.6];

export type WeatherId = 'sunny' | 'cloudy' | 'windy' | 'rain' | 'storm' | 'snow';

/** What a weather does to the light and the air; all of it can be eased. */
export interface Sky {
	clouds: number; // 0..1, the slider's
	wind: number; // 0..1, the slider's
	sun: number; // factor of the sun's or moon's strength
	ambient: number; // factor of the light from everywhere: an overcast sky spreads the sun's
	tint: Rgb; // factor of every colour
	rain: number; // 0..1 of the drops fall
	snow: number; // 0..1 of the flakes fall
	wet: number; // 0..1, wet ground is darker
	cover: number; // 0..1 of the ground lies under snow
	lightning: number; // 0..1, from 0.5 on it flashes
}

export interface Weather extends Sky {
	id: WeatherId;
	note: string;
}

const CLEAR: Sky = {
	clouds: 0.35,
	wind: 0.4,
	sun: 1,
	ambient: 1,
	tint: [1, 1, 1],
	rain: 0,
	snow: 0,
	wet: 0,
	cover: 0,
	lightning: 0
};

export const WEATHERS: Weather[] = [
	{ ...CLEAR, id: 'sunny', note: 'clear, a few clouds, a light wind' },
	{
		...CLEAR,
		id: 'cloudy',
		note: 'overcast: a weaker sun, softer shadows',
		clouds: 0.85,
		sun: 0.6,
		ambient: 1.4,
		tint: [0.94, 0.97, 1]
	},
	{ ...CLEAR, id: 'windy', note: 'strong gusts, the clouds run', clouds: 0.5, wind: 1 },
	{
		...CLEAR,
		id: 'rain',
		note: 'rain, the ground gets wet',
		clouds: 0.8,
		wind: 0.45,
		sun: 0.45,
		ambient: 1.45,
		tint: [0.86, 0.94, 1.02],
		rain: 0.35,
		wet: 1
	},
	{
		...CLEAR,
		id: 'storm',
		note: 'heavy slanted rain, dark, lightning',
		clouds: 1,
		wind: 1,
		sun: 0.25,
		ambient: 1.2,
		tint: [0.76, 0.86, 1.02],
		rain: 0.9,
		wet: 1,
		lightning: 1
	},
	{
		...CLEAR,
		id: 'snow',
		note: 'snow falls and slowly covers the ground',
		clouds: 0.6,
		wind: 0.25,
		sun: 0.65,
		ambient: 1.5,
		tint: [0.95, 0.98, 1.04],
		snow: 0.8,
		cover: 1
	}
];

export const weatherOf = (id: WeatherId): Weather => WEATHERS.find((w) => w.id === id)!;

/** The sky a weather ends up as, with the sliders' clouds and wind. */
export function skyOf(id: WeatherId, clouds: number, wind: number): Sky {
	return { ...weatherOf(id), clouds, wind };
}

const CHANGE = 1.4; // of the way left, a second
// the ground is slower than the air
const GROUND = { wet: 0.35, cover: 0.12 };
const MELT = 0.3;

const towards = (a: number, b: number, speed: number, dt: number) =>
	a + (b - a) * (1 - Math.exp(-speed * dt));

/** One frame nearer to `goal`; the same at every frame rate. */
export function easeSky(now: Sky, goal: Sky, dt: number): Sky {
	const ease = (key: Exclude<keyof Sky, 'tint'>, speed = CHANGE) =>
		towards(now[key], goal[key], speed, dt);
	return {
		clouds: ease('clouds'),
		wind: ease('wind'),
		sun: ease('sun'),
		ambient: ease('ambient'),
		tint: now.tint.map((v, i) => towards(v, goal.tint[i], CHANGE, dt)) as Rgb,
		rain: ease('rain'),
		snow: ease('snow'),
		wet: ease('wet', GROUND.wet),
		cover: ease('cover', goal.cover < now.cover ? MELT : GROUND.cover),
		lightning: ease('lightning')
	};
}

export const FLASH = { seconds: 0.5, pauseFrom: 4, pauseTo: 11 };

/** How bright a flash is `t` seconds after it began, 0..1: two pulses, then it fades. Two and
 *  with a long pause on purpose: more than three flashes a second can trigger seizures. */
export function flashAt(t: number): number {
	if (t < 0 || t >= FLASH.seconds) return 0;
	if (t < 0.07) return 1;
	if (t < 0.16) return 0.15;
	return 0.8 * (1 - (t - 0.16) / (FLASH.seconds - 0.16));
}
