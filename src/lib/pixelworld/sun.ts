// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-12
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The light of an hour of the day, pure: where the sun -- at night the moon -- stands, how
// strong it is and how it colours what it lights and what it does not. The light pass counts
// strengths into levels and multiplies the level's colour by one of the two tints. At 6 and 18
// the sun and the moon change over, both at strength 0, so nothing jumps.
export type Rgb = [number, number, number];

export interface SkyLight {
	/** Towards the light, length 1. */
	direction: Rgb;
	/** Direct light, 0..1. */
	strength: number;
	/** Light that comes from everywhere, also in the shadows, 0..1. */
	ambient: number;
	/** Colour factor where the direct light falls, and where it does not. */
	litTint: Rgb;
	shadeTint: Rgb;
	night: boolean;
}

const SIDE = 0.45; // the path leans towards +z: shadows fall away from the starting view
const NOON: Rgb = [1.04, 1, 0.94];
const DUSK: Rgb = [1.22, 0.88, 0.68];
const DAY_SHADE: Rgb = [0.9, 0.96, 1.08];
const MOON: Rgb = [0.6, 0.76, 1.12];
const NIGHT_SHADE: Rgb = [0.5, 0.6, 1];

const mix = (a: Rgb, b: Rgb, t: number) => a.map((v, i) => v + (b[i] - v) * t) as Rgb;
const smooth = (from: number, to: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
	return t * t * (3 - 2 * t);
};

/** hour 0..24: sunrise 6 (east, +x), noon 12, sunset 18. */
export function skyLight(hour: number): SkyLight {
	const turn = ((hour - 6) / 12) * Math.PI;
	const night = Math.sin(turn) < 0;
	const angle = night ? turn - Math.PI : turn; // the moon takes the same path at night
	const up = Math.sin(angle);
	const x = Math.cos(angle);
	const length = Math.hypot(x, up, SIDE);
	const risen = smooth(0, 0.3, up);
	// how deep the night is: 0 at dusk, 1 from about an hour later
	const depth = night ? risen : 0;
	return {
		direction: [x / length, up / length, SIDE / length],
		strength: risen * (night ? 0.34 : 0.72),
		ambient: night ? 0.16 - 0.06 * depth : 0.16 + 0.06 * risen,
		litTint: night ? mix(DUSK, MOON, risen) : mix(DUSK, NOON, smooth(0.1, 0.65, up)),
		shadeTint: mix(DAY_SHADE, NIGHT_SHADE, night ? 0.5 + 0.5 * depth : 0.5 - 0.5 * risen),
		night
	};
}

/** 15.5 -> "15:30" */
export function clockText(hour: number): string {
	const minutes = Math.round(hour * 60) % 1440;
	const two = (n: number) => String(n).padStart(2, '0');
	return `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}`;
}
