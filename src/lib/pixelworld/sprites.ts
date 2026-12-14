// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The grass as pixel art: each sprite is a list of blades, drawn pixel by pixel at load into one
// tile of a texture. A pixel holds no colour but two numbers the surface pass passes on: which
// ramp it belongs to and its shade, an offset in light levels (a light blade is one level ahead
// of the ground, a dark one behind). A plain pixel ('o', shade 0) gets exactly the ground's
// colour at the tuft's foot and melts into it; the tufts show where the light changes level.
import { DataTexture, FloatType, NearestFilter, RGBAFormat } from 'three';
import { RAMP } from './palettes';

/** The square the blades below are measured on; drawn at the size the panel asks for. Its right
 *  side stays free for the wind. */
export const SKETCH = 64;

/** What a character of a sprite is; '.' is empty. */
export const PIXELS: Record<string, { ramp: number; shade: number; flower?: boolean }> = {
	o: { ramp: RAMP.grass, shade: 0 }, // as the ground
	h: { ramp: RAMP.grass, shade: 1 }, // a light blade: one level above the ground, all of it
	r: { ramp: RAMP.grass, shade: -1 }, // a dark blade: one level below
	// a flower, hidden with the panel's switch: stem, petals, centre
	s: { ramp: RAMP.grass, shade: 0, flower: true },
	p: { ramp: RAMP.petal, shade: 0.4, flower: true },
	c: { ramp: RAMP.lamp, shade: 0, flower: true }
};

/** A blade: its foot's column, its height, how far its tip bends to the right, its width at the
 *  widest (all on the SKETCH square), and the character it is drawn with -- all of it, so it is one flat colour. */
export type Blade = [foot: number, height: number, bend: number, width: number, char: string];

export interface Sprite {
	id: string;
	/** How often it is planted, relative to the others. */
	weight: number;
	/** Grows in bunches: often where the field is lush, hardly ever elsewhere. */
	bunches?: boolean;
	/** A ground-coloured strip the blades grow out of: first column, last column, height. */
	base?: [number, number, number];
	/** Back to front: a later one covers an earlier one. */
	blades: Blade[];
	/** Column and height of a blossom's centre. */
	blossom?: [number, number];
}

// prettier-ignore
export const SPRITES: Sprite[] = [
	{
		id: 'low', weight: 34, base: [8, 53, 7],
		blades: [[11, 17, -4, 6, 'o'], [19, 22, 3, 7, 'o'], [28, 17, -3, 6, 'o'], [37, 24, 5, 7, 'o'], [46, 17, 5, 6, 'o']]
	},
	{
		id: 'wide', weight: 30, base: [8, 55, 8],
		blades: [[11, 19, -4, 7, 'o'], [20, 25, -4, 7, 'o'], [30, 20, 4, 6, 'o'], [38, 25, 4, 7, 'o'], [48, 17, 5, 6, 'o']]
	},
	{
		id: 'leaning', weight: 20, base: [8, 51, 7],
		blades: [[12, 19, 6, 6, 'o'], [22, 26, 9, 7, 'o'], [33, 21, 8, 7, 'o'], [43, 17, 7, 6, 'o']]
	},
	{
		id: 'three', weight: 0.75, bunches: true, // the first pixel study's grass texture
		blades: [[21, 15, -5, 7, 'h'], [33, 17, 8, 6, 'r'], [27, 27, 9, 9, 'h']]
	},
	{
		id: 'fan', weight: 0.6, bunches: true,
		blades: [[32, 25, 5, 8, 'r'], [22, 17, -7, 7, 'r'], [27, 27, -5, 8, 'h'], [37, 18, 8, 7, 'h']]
	},
	{
		id: 'pair', weight: 0.5, bunches: true,
		blades: [[25, 21, -7, 8, 'r'], [30, 25, 8, 9, 'h'], [22, 12, -4, 6, 'h']]
	},
	{
		id: 'flower', weight: 0.2, bunches: true,
		blades: [[29, 28, 1, 3, 's'], [24, 16, -6, 7, 'h'], [34, 18, 7, 7, 'r']],
		blossom: [30, 29]
	}
];

// a blossom, around its centre; the small one for small tufts
const BLOSSOM = ['.ppp.', 'ppppp', 'ppcpp', 'ppppp', '.ppp.'];
const SMALL_BLOSSOM = ['.p.', 'pcp', '.p.'];
const SMALL = 28; // pixels, a tuft

/** A sprite as text, `size` pixels both ways: one character per pixel, the top row first.
 *  `thickness` widens (above 1) or slims the blades. */
export function drawSprite({ base, blades, blossom }: Sprite, size: number, thickness = 1) {
	const scale = size / SKETCH;
	const grid = Array.from({ length: size }, () => Array<string>(size).fill('.'));
	const [from, to, top] = (base ?? [0, 0, 0]).map((v) => Math.round(v * scale));
	for (let y = 0; y < top; y++) {
		const inset = y === top - 1 ? 1 : 0; // rounded off
		grid[y].fill('o', from + inset, to + 1 - inset);
	}
	for (const [foot, tall, bend, widest, char] of blades) {
		const height = Math.max(2, Math.round(tall * scale));
		for (let y = 0; y < height; y++) {
			const t = y / (height - 1);
			// a leaf: narrow at the foot, widest below the middle, a point at the tip
			const leaf = Math.sin(Math.PI * Math.pow(0.08 + 0.92 * t, 0.75));
			const width = Math.max(1, Math.round(widest * scale * thickness * leaf));
			const x = Math.round((foot + bend * t * t) * scale - width / 2); // bends more towards the tip
			grid[y].fill(char, Math.max(0, x), x + width);
		}
	}
	if (blossom) {
		const [column, row] = blossom.map((v) => Math.round(v * scale));
		const shape = size < SMALL ? SMALL_BLOSSOM : BLOSSOM;
		const half = (shape.length - 1) / 2;
		shape.forEach((line, r) =>
			[...line].forEach((char, c) => {
				if (char !== '.') grid[row + half - r][column - half + c] = char;
			})
		);
	}
	return grid.reverse().map((row) => row.join(''));
}

/** The sprites side by side: r the ramp id (0 empty), g the shade, b 1 for a flower. Bottom row first (v up). */
export function spriteTexture(size: number, thickness: number): DataTexture {
	const width = size * SPRITES.length;
	const data = new Float32Array(width * size * 4);
	SPRITES.forEach((sprite, s) =>
		drawSprite(sprite, size, thickness).forEach((row, r) =>
			[...row].forEach((char, c) => {
				const pixel = PIXELS[char];
				if (!pixel) return;
				const at = ((size - 1 - r) * width + s * size + c) * 4;
				data.set([pixel.ramp, pixel.shade, pixel.flower ? 1 : 0, 1], at);
			})
		)
	);
	const texture = new DataTexture(data, width, size, RGBAFormat, FloatType);
	texture.minFilter = texture.magFilter = NearestFilter;
	texture.needsUpdate = true;
	return texture;
}

/** The sprite a random number 0..1 falls on, by weight. `lush` 0..1 is how lush the place is:
 *  the sprites that grow in bunches come up to 4 times as often there, or not at all. */
export function pickSprite(random: number, lush = 0.25): number {
	const weights = SPRITES.map((s) => (s.bunches ? s.weight * lush * 4 : s.weight));
	let left = random * weights.reduce((sum, w) => sum + w, 0);
	for (let i = 0; i < SPRITES.length; i++) if ((left -= weights[i]) < 0) return i;
	return SPRITES.length - 1;
}
