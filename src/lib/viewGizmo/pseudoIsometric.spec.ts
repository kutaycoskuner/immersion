// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// Tests for the pseudo-isometric camera's math: whole steps from anywhere, and an easing that
// does not depend on the frame rate.
// Run: pnpm test:unit --run
import { describe, expect, it } from 'vitest';
import { approach, nextStep } from './pseudoIsometric';

describe('nextStep', () => {
	it('goes one step on from a step', () => {
		expect(nextStep(1, 0.2, 1)).toBeCloseTo(1.2);
		expect(nextStep(1, 0.2, -1)).toBeCloseTo(0.8);
		expect(nextStep(45, 30, 1, 45)).toBeCloseTo(75);
	});
	it('goes to the next whole step from in between', () => {
		expect(nextStep(1.07, 0.2, 1)).toBeCloseTo(1.2);
		expect(nextStep(1.07, 0.2, -1)).toBeCloseTo(1);
		expect(nextStep(50, 30, -1, 45)).toBeCloseTo(45);
	});
	it('does not stand still on a step reached almost', () => {
		expect(nextStep(1.19999, 0.2, 1)).toBeCloseTo(1.4);
		expect(nextStep(1.20001, 0.2, -1)).toBeCloseTo(1);
	});
});

describe('approach', () => {
	it('moves as far in two half frames as in one', () => {
		expect(approach(approach(0, 1, 0.01), 1, 0.01)).toBeCloseTo(approach(0, 1, 0.02));
	});
	it('never goes past its end', () => {
		expect(approach(0, 1, 10)).toBeLessThanOrEqual(1);
	});
});
