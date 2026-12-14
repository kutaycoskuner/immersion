// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// What stands in the pixel world: the ground, the objects (a small stone ruin, as data) and the
// field of grass. Only geometry; the materials are $lib/materials/pixelworld.mat. Every surface
// geometry carries its ramp id as the vertex attribute `ramp`.
import {
	BoxGeometry,
	BufferAttribute,
	BufferGeometry,
	CylinderGeometry,
	Euler,
	IcosahedronGeometry,
	InstancedBufferAttribute,
	InstancedBufferGeometry,
	PlaneGeometry,
	Quaternion,
	SphereGeometry
} from 'three';
import { RAMP } from './palettes';
import { pickSprite, SKETCH, SPRITES } from './sprites';

export const FIELD = 44; // units, the ground's side
// both for tufts of SKETCH pixels; smaller ones stand closer
const BUNCH_EVERY = 4.2; // units between bunches of standing blades
const TUFT_EVERY = 0.7; // units between tufts, before they are moved about
/** Only the upper part of the hills is lush, so there is flat grass between the bunches. */
const lush = (height: number) => Math.min(1, Math.max(0, (height - 0.5) / 0.3));

type V3 = [number, number, number];
type Shape =
	| { kind: 'box'; size: V3 }
	| { kind: 'column'; radius: number; height: number }
	| { kind: 'rock'; radius: number };

const RUIN_SCALE = 1.3; // the whole ruin, so it stands out of the grass

/** The ruin, before RUIN_SCALE: shape, centre, turn (degrees). */
export const OBJECTS: { shape: Shape; at: V3; turn?: V3 }[] = [
	{ shape: { kind: 'box', size: [1.5, 0.4, 1.5] }, at: [-2.4, 0.2, -1.6], turn: [0, 12, 0] },
	{ shape: { kind: 'column', radius: 0.5, height: 2.8 }, at: [-2.4, 1.8, -1.6] },
	{ shape: { kind: 'box', size: [1.4, 0.35, 1.4] }, at: [-2.4, 3.37, -1.6], turn: [0, 12, 0] },
	{ shape: { kind: 'box', size: [1.5, 0.4, 1.5] }, at: [1.6, 0.2, -2.6], turn: [0, -6, 0] },
	{ shape: { kind: 'column', radius: 0.5, height: 1.1 }, at: [1.6, 0.95, -2.6] },
	{ shape: { kind: 'column', radius: 0.45, height: 1.9 }, at: [2.9, 0.42, 0.1], turn: [90, 0, 28] },
	{ shape: { kind: 'box', size: [1, 1, 1] }, at: [-0.9, 0.42, 1.5], turn: [6, 34, 4] },
	{ shape: { kind: 'rock', radius: 0.75 }, at: [-4.8, 0.3, 1.6], turn: [20, 40, 0] },
	{ shape: { kind: 'rock', radius: 0.4 }, at: [-3.9, 0.15, 2.3], turn: [70, 10, 30] },
	{ shape: { kind: 'rock', radius: 0.55 }, at: [4.9, 0.2, -3.4], turn: [10, 80, 15] }
];

function withRamp<G extends BufferGeometry>(geometry: G, ramp: number): G {
	const count = geometry.getAttribute('position').count;
	geometry.setAttribute('ramp', new BufferAttribute(new Float32Array(count).fill(ramp), 1));
	return geometry;
}

function shapeGeometry(shape: Shape): BufferGeometry {
	if (shape.kind === 'box') return new BoxGeometry(...shape.size);
	if (shape.kind === 'column')
		return new CylinderGeometry(shape.radius, shape.radius, shape.height, 24);
	return new IcosahedronGeometry(shape.radius, 0); // flat faces: a rock
}

/** The objects' geometries, standing in their places. */
export function objectGeometries(): BufferGeometry[] {
	return OBJECTS.map(({ shape, at, turn = [0, 0, 0] }) => {
		const euler = new Euler(...(turn.map((d) => (d * Math.PI) / 180) as V3));
		const geometry = shapeGeometry(shape);
		geometry.applyQuaternion(new Quaternion().setFromEuler(euler));
		geometry.translate(...at).scale(RUIN_SCALE, RUIN_SCALE, RUIN_SCALE);
		return withRamp(geometry, RAMP.stone);
	});
}

export function groundGeometry(): BufferGeometry {
	return withRamp(new PlaneGeometry(FIELD, FIELD).rotateX(-Math.PI / 2), RAMP.grass);
}

export function lampGeometry(): BufferGeometry {
	return withRamp(new SphereGeometry(0.16, 12, 8), RAMP.lamp);
}

/** Rain drops or snowflakes: one quad (x -0.5..0.5, y 0..1) and four random numbers each; where
 *  they are, the shaders work out from the time. */
export function fallingGeometry(count: number): InstancedBufferGeometry {
	const random = seeded(23);
	const quad = new PlaneGeometry(1, 1).translate(0, 0.5, 0);
	const geometry = new InstancedBufferGeometry();
	geometry.index = quad.index;
	geometry.setAttribute('position', quad.getAttribute('position'));
	const numbers = Float32Array.from({ length: count * 4 }, random);
	geometry.setAttribute('random', new InstancedBufferAttribute(numbers, 4));
	geometry.instanceCount = count;
	return geometry;
}

/** Random numbers that are the same every time, so the field is (mulberry32). */
export function seeded(seed: number): () => number {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** Smooth random hills 0..1 over the field, one every `size` units: where it is lush. */
function hills(random: () => number, size: number): (x: number, z: number) => number {
	const side = Math.ceil(FIELD / size) + 2;
	const heights = Array.from({ length: side * side }, random);
	const ease = (t: number) => t * t * (3 - 2 * t);
	return (x, z) => {
		const [u, v] = [(x + FIELD / 2) / size, (z + FIELD / 2) / size];
		const [i, j] = [Math.floor(u), Math.floor(v)];
		const [s, t] = [ease(u - i), ease(v - j)];
		const at = (di: number, dj: number) => heights[(j + dj) * side + i + di];
		return (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t;
	};
}

/** The field: one tuft per cell of a grid, moved about within it, so it is neither in rows nor
 *  bare anywhere. `size` is a tuft's, in pixels. One quad (x -0.5..0.5, y 0..1), a foot and a sprite number per tuft. */
export function grassGeometry(size: number): InstancedBufferGeometry {
	const scale = size / SKETCH;
	const every = TUFT_EVERY * scale;
	const random = seeded(7);
	const perSide = Math.floor(FIELD / every);
	const feet = new Float32Array(perSide * perSide * 3);
	const sprites = new Float32Array(perSide * perSide);
	const height = hills(random, BUNCH_EVERY * scale);
	// a few tufts whose quad can be shown: the blades that stand out are rarer, so more of them
	const marked = new Float32Array(perSide * perSide);
	const mark = seeded(11);
	for (let i = 0; i < sprites.length; i++) {
		const column = i % perSide;
		const row = Math.floor(i / perSide);
		feet[i * 3] = (column + random()) * every - FIELD / 2;
		feet[i * 3 + 2] = (row + random()) * every - FIELD / 2;
		sprites[i] = pickSprite(random(), lush(height(feet[i * 3], feet[i * 3 + 2])));
	}
	for (let i = 0; i < marked.length; i++)
		marked[i] = mark() < (SPRITES[sprites[i]].bunches ? 0.06 : 0.003) ? 1 : 0;
	const quad = new PlaneGeometry(1, 1).translate(0, 0.5, 0);
	const geometry = new InstancedBufferGeometry();
	geometry.index = quad.index;
	geometry.setAttribute('position', quad.getAttribute('position'));
	geometry.setAttribute('foot', new InstancedBufferAttribute(feet, 3));
	geometry.setAttribute('sprite', new InstancedBufferAttribute(sprites, 1));
	geometry.setAttribute('marked', new InstancedBufferAttribute(marked, 1));
	geometry.instanceCount = sprites.length;
	return geometry;
}
