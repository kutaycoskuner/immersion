// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// Tests for the pixel world's data: every ramp has a colour per level, the sprites are drawn
// with known characters at the right size and land in the texture the right way up, the sun's
// day has no jumps, the field covers the ground.
// Run: pnpm test:unit --run
import { describe, expect, it } from 'vitest';
import { LEVELS, RAMP, RAMPS, rampColors } from './palettes';
import { drawSprite, PIXELS, SPRITES, pickSprite, spriteTexture } from './sprites';
import { SLIDERS, START } from './settings';
import { clockText, skyLight } from './sun';
import { WEATHERS, easeSky, flashAt, FLASH, skyOf } from './weather';
import { FIELD, grassGeometry } from './world';

describe('palettes', () => {
	it('has LEVELS colours per ramp, in the order of the ids, unconverted', () => {
		for (const ramp of Object.values(RAMPS)) expect(ramp).toHaveLength(LEVELS);
		const colors = rampColors();
		expect(colors).toHaveLength(LEVELS * Object.keys(RAMP).length);
		const stone = colors[(RAMP.stone - 1) * LEVELS];
		expect(stone.r).toBeCloseTo(0x2c / 255);
		expect(stone.b).toBeCloseTo(0x47 / 255);
	});
});

const SIZE = START.grass;

describe('sprites', () => {
	it('are squares of known characters at every size and thickness of the panel', () => {
		const { min, max } = SLIDERS.find((s) => s.key === 'grass')!;
		const thickest = SLIDERS.find((s) => s.key === 'blade')!.max;
		for (const size of [8, min, SIZE, max, max * 2.5])
			for (const sprite of SPRITES) {
				const rows = drawSprite(sprite, size, thickest);
				expect(rows).toHaveLength(size);
				for (const row of rows) {
					expect(row).toHaveLength(size);
					expect([...row].filter((char) => char !== '.' && !(char in PIXELS))).toEqual([]);
				}
			}
	});
	it('stand upright in the texture: the last row is its first', () => {
		const data = spriteTexture(SIZE, 1).image.data as unknown as Float32Array;
		const bottom = drawSprite(SPRITES[0], SIZE)[SIZE - 1];
		[...bottom].forEach((char, c) => expect(data[c * 4]).toBe(PIXELS[char]?.ramp ?? 0));
	});
	it('are picked by weight', () => {
		expect(pickSprite(0)).toBe(0);
		expect(pickSprite(0.99999)).toBe(SPRITES.length - 1);
	});
	it('that grow in bunches do not grow where it is not lush', () => {
		for (let random = 0; random < 1; random += 0.001)
			expect(SPRITES[pickSprite(random, 0)].bunches).toBeFalsy();
	});
});

describe('skyLight', () => {
	it('lights from above all day and night, towards a unit direction', () => {
		for (let hour = 0; hour <= 24; hour += 0.25) {
			const { direction } = skyLight(hour);
			expect(Math.hypot(...direction)).toBeCloseTo(1);
			expect(direction[1]).toBeGreaterThanOrEqual(-1e-9);
		}
		expect(skyLight(12).night).toBe(false);
		expect(skyLight(0).night).toBe(true);
	});
	it('does not jump between one minute and the next', () => {
		const values = (h: number) => {
			const s = skyLight(h % 24);
			return [s.strength, s.ambient, ...s.shadeTint, ...s.litTint];
		};
		for (let minute = 0; minute < 1440; minute++) {
			const [a, b] = [values(minute / 60), values((minute + 1) / 60)];
			a.forEach((v, i) => expect(Math.abs(v - b[i])).toBeLessThan(0.03));
		}
	});
	it('writes the hour as a clock', () => {
		expect(clockText(15.5)).toBe('15:30');
		expect(clockText(24)).toBe('00:00');
	});
});

describe('grassGeometry', () => {
	it('plants the whole field, the same every time', () => {
		const feet = grassGeometry(SIZE).getAttribute('foot').array as Float32Array;
		const reach = Math.max(...feet.filter((_, i) => i % 3 === 0));
		expect(reach).toBeGreaterThan(FIELD / 2 - 1);
		expect(reach).toBeLessThanOrEqual(FIELD / 2);
		expect(grassGeometry(SIZE).getAttribute('foot').array).toEqual(feet);
	});
});

describe('weather', () => {
	it('keeps the sliders in their range', () => {
		for (const { clouds, wind } of WEATHERS)
			for (const value of [clouds, wind]) expect(value >= 0 && value <= 1).toBe(true);
	});
	it('turns into another one, the same at every frame rate', () => {
		const goal = skyOf('storm', 1, 1);
		let [fast, slow] = [skyOf('sunny', 0, 0), skyOf('sunny', 0, 0)];
		for (let i = 0; i < 60; i++) fast = easeSky(fast, goal, 1 / 60);
		for (let i = 0; i < 20; i++) slow = easeSky(slow, goal, 1 / 20);
		expect(fast.rain).toBeCloseTo(slow.rain);
		for (let i = 0; i < 600; i++) slow = easeSky(slow, goal, 1 / 20);
		expect(slow.rain).toBeCloseTo(goal.rain);
		expect(slow.tint[0]).toBeCloseTo(goal.tint[0]);
	});
	it('never flashes more than twice, with a pause after it', () => {
		let pulses = 0;
		for (let t = 0; t < FLASH.seconds; t += 0.001)
			if (flashAt(t) > 0.5 && flashAt(t - 0.001) <= 0.5) pulses++;
		expect(pulses).toBe(2);
		expect(flashAt(FLASH.seconds)).toBe(0);
		expect(FLASH.pauseFrom).toBeGreaterThan(1);
	});
});
