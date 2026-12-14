// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-12
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The pixel world's colours, as data. Every surface has a ramp: LEVELS colours from its darkest
// shadow to its brightest light. The light pass (light-frag.glsl) never computes a colour, it
// counts a surface's light in levels and takes that colour -- this is what makes the light
// discrete. The hue turns along a ramp (shadows towards blue, light towards yellow) instead of
// only getting darker, as a pixel artist would pick them. Colours are written to the screen as
// they are here (no colour space conversion in between).
import { Color, NoColorSpace } from 'three';

export const LEVELS = 6;

/** A surface's ramp id, as the surface pass writes it; 0 is "nothing drawn". */
export const RAMP = { grass: 1, stone: 2, petal: 3, lamp: 4, rain: 5, snow: 6 } as const;

export const RAMPS: Record<keyof typeof RAMP, string[]> = {
	grass: ['#1b3a3f', '#24554a', '#33734b', '#4f9450', '#7fb454', '#b5d365'],
	stone: ['#2c3047', '#434961', '#62677c', '#878b98', '#b0b0b0', '#dcd6c6'],
	petal: ['#4a4a72', '#7375a0', '#a3a3c6', '#d0cbe0', '#f1ecf0', '#fffdf2'],
	lamp: ['#ffe9a8', '#ffe9a8', '#ffe9a8', '#ffe9a8', '#ffe9a8', '#ffe9a8'],
	rain: ['#3d5b78', '#527590', '#7197ab', '#93b8c4', '#b7d6da', '#dceeea'],
	snow: ['#454d66', '#666f87', '#929bab', '#bcc2cb', '#dfe5ea', '#fbfdff']
};

/** A '#rrggbb' as it is, without three's conversion to linear. */
export const plainColor = (hex: string) => new Color().setStyle(hex, NoColorSpace);

/** All ramps one after another in the order of their ids: the light pass's uRamps. */
export function rampColors(): Color[] {
	const names = (Object.keys(RAMP) as (keyof typeof RAMP)[]).sort((a, b) => RAMP[a] - RAMP[b]);
	return names.flatMap((name) => RAMPS[name].map(plainColor));
}
