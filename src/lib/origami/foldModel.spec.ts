// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-01
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// Tests for the fold format and the fold model with the bundled files (static/origami/, read through models.ts as the page does):
// both load without problems; flat at T = 0; folded, the cube closes to 8 corners and the
// dodecahedron to 20, with every face's front inside (valley folds) -- the solid is closed,
// not just folded somewhere. And a broken file lists its problems instead of throwing. The
// version chain: the version 1 samples (fixtures/, kept for good) read as the bundled version
// 2 files, the upgrade works on a copy and is idempotent, unknown versions are refused. The
// paper plane: crease, flat folds through layers, flip and the final pose.
// Run: pnpm test:unit --run
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { bundledModel } from './models';
import { parseFoldModel, stepCount, type FoldModel } from './foldFormat';
import { CURRENT_VERSION, upgradeFoldData } from './foldVersions';
import cubeV1 from './fixtures/cube.v1.json';
import dodecahedronV1 from './fixtures/dodecahedron.v1.json';
import { LAYER_GAP, buildFoldNet, setProgress } from './foldModel';

function load(name: string): FoldModel {
	const result = parseFoldModel(bundledModel(name)?.data);
	if (!result.ok) throw new Error(result.errors.join('\n'));
	return result.model;
}

/** Every corner of every face, in world space, at the stage T. */
function corners(model: FoldModel, T: number): THREE.Vector3[] {
	const net = buildFoldNet(model, () => ({
		front: new THREE.MeshBasicMaterial(),
		back: new THREE.MeshBasicMaterial()
	}));
	setProgress(net, T);
	net.root.updateMatrixWorld(true);
	const out: THREE.Vector3[] = [];
	for (const [name, parts] of Object.entries(net.faces))
		for (const p of model.faces[name].points) {
			const [x, y] = model.points[p];
			out.push(new THREE.Vector3(x, 0, -y).applyMatrix4(parts.frame.matrixWorld));
		}
	return out;
}

function distinct(points: THREE.Vector3[]): THREE.Vector3[] {
	const out: THREE.Vector3[] = [];
	for (const p of points) if (!out.some((q) => q.distanceTo(p) < 1e-4)) out.push(p);
	return out;
}

describe.each([
	['cube', 8],
	['dodecahedron', 20]
])('%s', (name, vertices) => {
	const model = load(name);

	it('lies flat at T = 0', () => {
		for (const p of corners(model, 0)) expect(Math.abs(p.y)).toBeLessThan(1e-9);
	});

	it(`closes to a solid with ${vertices} corners when every step is done`, () => {
		const folded = distinct(corners(model, stepCount(model)));
		expect(folded.length).toBe(vertices);
		// all corners of a regular solid are equally far from its centre
		const centre = folded
			.reduce((s, p) => s.add(p), new THREE.Vector3())
			.divideScalar(folded.length);
		const r = folded.map((p) => p.distanceTo(centre));
		expect(Math.max(...r) - Math.min(...r)).toBeLessThan(1e-6);
	});

	it('puts every face on its own place (no face on top of another, none missing)', () => {
		// 20 corners alone can be fooled: two faces on one spot still leave every corner there
		const places = [...faceCorners(model, stepCount(model)).values()].map((cs) =>
			cs.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(cs.length)
		);
		expect(distinct(places).length).toBe(Object.keys(model.faces).length);
	});

	it('is not closed half way through the steps', () => {
		expect(distinct(corners(model, stepCount(model) / 2)).length).toBeGreaterThan(vertices);
	});
});

/** Every face as its world corners at the stage T, by name. */
function faceCorners(model: FoldModel, T: number): Map<string, THREE.Vector3[]> {
	const net = buildFoldNet(model, () => ({
		front: new THREE.MeshBasicMaterial(),
		back: new THREE.MeshBasicMaterial()
	}));
	setProgress(net, T);
	net.root.updateMatrixWorld(true);
	const out = new Map<string, THREE.Vector3[]>();
	for (const [name, parts] of Object.entries(net.faces))
		out.set(
			name,
			model.faces[name].points.map((p) => {
				const [x, y] = model.points[p];
				return new THREE.Vector3(x, 0, -y).applyMatrix4(parts.frame.matrixWorld);
			})
		);
	return out;
}

/** true when the segment crosses the inside of the (convex, planar) polygon. */
function segmentHitsFace(p0: THREE.Vector3, p1: THREE.Vector3, face: THREE.Vector3[]): boolean {
	const n = new THREE.Vector3()
		.crossVectors(face[1].clone().sub(face[0]), face[2].clone().sub(face[0]))
		.normalize();
	const d0 = p0.clone().sub(face[0]).dot(n);
	const d1 = p1.clone().sub(face[0]).dot(n);
	if (d0 * d1 > -1e-12 || Math.abs(d0 - d1) < 1e-9) return false; // same side or touching
	const x = p0.clone().lerp(p1, d0 / (d0 - d1));
	return face.every((a, i) => {
		const b = face[(i + 1) % face.length];
		return new THREE.Vector3().crossVectors(b.clone().sub(a), x.clone().sub(a)).dot(n) > 1e-4;
	});
}

describe('the collision check itself', () => {
	it('sees two squares that cross, and not two that only share an edge', () => {
		const sq = (pts: number[][]) => pts.map(([x, y, z]) => new THREE.Vector3(x, y, z));
		const flat = sq([
			[0, 0, 0],
			[2, 0, 0],
			[2, 0, 2],
			[0, 0, 2]
		]);
		const crossing = sq([
			[1, -1, -1],
			[1, 1, -1],
			[1, 1, 3],
			[1, -1, 3]
		]);
		const hinged = sq([
			[2, 0, 0],
			[2, 2, 0],
			[2, 2, 2],
			[2, 0, 2]
		]);
		const hits = (A: THREE.Vector3[], B: THREE.Vector3[]) =>
			A.some((p, k) => segmentHitsFace(p, A[(k + 1) % A.length], B)) ||
			B.some((p, k) => segmentHitsFace(p, B[(k + 1) % B.length], A));
		expect(hits(flat, crossing)).toBe(true);
		expect(hits(flat, hinged)).toBe(false);
	});
});

describe.each(['cube', 'dodecahedron'])(
	'%s folds without faces passing through each other',
	(name) => {
		it('at every stage from flat to finished', () => {
			const model = load(name);
			const hits = new Set<string>();
			for (let s = 0; s <= 60; s++) {
				const faces = [...faceCorners(model, (stepCount(model) * s) / 60)];
				for (let i = 0; i < faces.length; i++)
					for (let j = i + 1; j < faces.length; j++) {
						const [[na, A], [nb, B]] = [faces[i], faces[j]];
						for (const [P, Q] of [
							[A, B],
							[B, A]
						])
							if (P.some((p, k) => segmentHitsFace(p, P[(k + 1) % P.length], Q)))
								hits.add(`${na} / ${nb}`);
					}
			}
			expect([...hits]).toEqual([]);
		});
	}
);

describe('parseFoldModel', () => {
	it('lists every problem of a broken file instead of throwing', () => {
		const result = parseFoldModel({
			format: 'immersion-fold',
			version: 2,
			name: 'broken',
			points: { a: [0, 0], b: [1, 0], c: [1, 1], d: [0, 1] },
			faces: {
				one: { points: ['a', 'b', 'c', 'd'], base: true },
				two: { points: ['d', 'c', 'b', 'a'] }
			},
			folds: [
				{
					id: 'f',
					line: ['a', 'x'],
					fixed: 'one',
					moving: 'two',
					direction: 'sideways',
					angle: 270
				}
			],
			steps: [
				{ actions: [{ do: 'fold', folds: ['f', 'g'] }, { do: 'spin' }, { do: 'flip', axis: 'q' }] },
				{ actions: [] }
			]
		});
		expect(result.ok).toBe(false);
		const text = !result.ok ? result.errors.join('\n') : '';
		expect(text).toContain('face two: corners must run counter-clockwise');
		expect(text).toContain('line must be two known point names');
		expect(text).toContain('direction must be valley or mountain');
		expect(text).toContain('angle must be a number from 0 to 180');
		expect(text).toContain('unknown folds f, g'); // f is broken itself, so unknown too
		expect(text).toContain('do must be fold, crease, flip, place or fold-through');
		expect(text).toContain('flip axis must be x or y');
		expect(text).toContain('step 2: needs actions');
	});

	it('wants a flat fold to lay the face flat (180 degrees)', () => {
		const model = structuredClone(bundledModel('cube')!.data) as { folds: { type: string }[] };
		model.folds[0].type = 'flat'; // the cube's folds are 90 degrees
		const result = parseFoldModel(model);
		expect(!result.ok && result.errors.join()).toContain('angle must be 180, is 90');
	});

	it('refuses a fold folded twice', () => {
		const model = structuredClone(bundledModel('cube')!.data) as { steps: unknown[] };
		model.steps.push({ actions: [{ do: 'fold', folds: ['fold-top'] }] });
		const result = parseFoldModel(model);
		expect(!result.ok && result.errors.join()).toContain(
			'fold fold-top is already folded in step 2'
		);
	});
});

describe('version chain', () => {
	const samples = { cube: cubeV1, dodecahedron: dodecahedronV1 };

	it.each(Object.entries(samples))(
		'a version 1 %s file reads as the bundled version 2',
		(name, v1) => {
			const result = parseFoldModel(v1);
			expect(result.ok).toBe(true);
			if (!result.ok) return;
			expect(result.from).toBe(1);
			expect(result.notes.join()).toContain('grouped into');
			expect(result.model).toEqual(load(name));
		}
	);

	it('upgrades on a copy and is idempotent (a file that lost its version)', () => {
		const once = upgradeFoldData(cubeV1);
		expect((cubeV1 as { version: number }).version).toBe(1); // the input is untouched
		if (!once.ok) throw new Error('upgrade failed');
		const again = upgradeFoldData({ ...once.data, version: undefined });
		expect(again.ok && again.data.steps).toEqual(once.data.steps);
		expect(again.ok && again.data.folds).toEqual(once.data.folds);
	});

	it('refuses versions it does not know', () => {
		for (const version of [0, CURRENT_VERSION + 1, 1.5, 'two']) {
			const result = parseFoldModel({ ...cubeV1, version });
			expect(!result.ok && result.errors.join()).toContain('is not supported');
		}
	});

	it('the bundled files are written in the current version', () => {
		for (const name of ['cube', 'dodecahedron', 'plane'])
			expect((bundledModel(name)!.data as { version: number }).version).toBe(CURRENT_VERSION);
	});
});

describe('paper plane (flat folds through layers, crease, flip, fold-through, pose)', () => {
	const model = load('plane');
	const H = 1 + Math.SQRT2; // the sheet's height: the step-3 creases end on the corners
	// the steps: 1 crease the centre, 2 corners, 3 edges, 4 flip, 5 fold in half, 6 stand it
	// on its keel, 7 wings (fold-through)
	const net = buildFoldNet(model, () => ({
		front: new THREE.MeshBasicMaterial(),
		back: new THREE.MeshBasicMaterial()
	}));

	/** Where a corner of a face is in the world at the stage T. */
	function where(face: string, point: string, T: number): THREE.Vector3 {
		setProgress(net, T);
		net.root.updateMatrixWorld(true);
		const [x, y] = model.points[point];
		return new THREE.Vector3(x, 0, -y).applyMatrix4(net.faces[face].frame.matrixWorld);
	}
	const creaseOf = (id: string) => net.hinges.find((h) => h.fold.id === id)!.crease;

	it('step 1 creases the centre: closed half way, open again at its end, the line stays', () => {
		expect(creaseOf('half').visible).toBe(false); // built at T = 0: no crease yet
		expect(Math.abs(where('body-right', 'R0', 0.25).y)).toBeGreaterThan(0.9); // upright
		expect(Math.abs(where('body-right', 'R0', 0.5).x)).toBeGreaterThan(0.9); // closed: x = -1
		expect(where('body-right', 'BR', 1).distanceTo(new THREE.Vector3(1, 0, 0))).toBeLessThan(1e-9);
		expect(creaseOf('half').visible).toBe(true);
		expect(creaseOf('corner-left').visible).toBe(false); // not made yet
	});

	it('step 2 puts the top corners on the centre line', () => {
		const corner = where('tip-left', 'L0', 2);
		expect(corner.x).toBeCloseTo(0, 6);
		expect(corner.z).toBeCloseTo(-(H - 1), 6);
	});

	it('step 3 leaves the old corner where step 2 put it (it stays on the body)', () => {
		// within a few layer gaps: the lifts turn with the frames while the folds move
		const start = where('tip-left', 'L0', 2);
		for (const T of [2.25, 2.5, 2.75, 3])
			expect(where('tip-left', 'L0', T).distanceTo(start)).toBeLessThan(4 * LAYER_GAP);
	});

	it('step 3 stacks the layers in order: body, then flap and tip level, then the side on top', () => {
		const height = (face: string) => {
			setProgress(net, 3);
			net.root.updateMatrixWorld(true);
			return new THREE.Vector3().setFromMatrixPosition(net.faces[face].frame.matrixWorld).y;
		};
		expect(height('flap-left')).toBeCloseTo(LAYER_GAP, 9);
		expect(height('tip-left')).toBeCloseTo(LAYER_GAP, 9); // level with the flap, not through the body
		expect(height('side-left')).toBeCloseTo(2 * LAYER_GAP, 9);
	});

	it('step 3 lays the slanted edge on the centre line', () => {
		expect(where('flap-left', 'Lb', 3).x).toBeCloseTo(0, 2);
	});

	it('every folding step ends flat: all layers within a few gaps of the ground', () => {
		for (const T of [1, 2, 3, 4, 5])
			for (const p of corners(model, T)) expect(Math.abs(p.y)).toBeLessThan(0.05);
	});

	it('step 4 turns the paper over: the left edge goes right', () => {
		expect(where('body-left', 'BL', 4).x).toBeCloseTo(1, 6);
	});

	it('step 5 folds the right half onto the left one, upwards (the paper is turned over)', () => {
		expect(where('body-right', 'BR', 4.5).y).toBeGreaterThan(0.5);
		for (const p of corners(model, 5)) expect(p.x).toBeGreaterThan(-1e-6);
	});

	/** A face's front direction in the world at T. */
	function normal(face: string, T: number): THREE.Vector3 {
		setProgress(net, T);
		net.root.updateMatrixWorld(true);
		return new THREE.Vector3(0, 1, 0).transformDirection(net.faces[face].frame.matrixWorld);
	}
	const pieces = (wing: string) => Object.keys(model.faces).filter((f) => f.endsWith(`~${wing}`));

	it('step 7: the fold-through split every layer of each half it crosses into keel and wing', () => {
		// all four layers of a half lie under the line near the nose: body, side, flap, tip
		for (const side of ['left', 'right'])
			expect(pieces(`wing-${side}`).sort()).toEqual(
				['body', 'flap', 'side', 'tip'].map((f) => `${f}-${side}~wing-${side}`)
			);
	});

	it('step 7 moves every piece rigidly: keel pieces stay, wing pieces move exactly with their wing', () => {
		// same plane is not enough: a piece turned the wrong way lies in the wing's plane too
		const frames = (T: number) => {
			setProgress(net, T);
			net.root.updateMatrixWorld(true);
			return Object.fromEntries(
				Object.keys(model.faces).map((f) => [f, net.faces[f].frame.matrixWorld.clone()])
			);
		};
		const start = frames(6);
		for (const T of [6.25, 6.5, 6.75, 7]) {
			const now = frames(T);
			for (const face of Object.keys(model.faces)) {
				const half = face.includes('left') ? 'left' : 'right';
				const lead = face.includes('~wing') ? `body-${half}~wing-${half}` : `body-${half}`;
				const motion = now[lead].clone().multiply(start[lead].clone().invert());
				const expected = motion.multiply(start[face]);
				for (const p of model.faces[face].points) {
					const [x, y] = model.points[p];
					const at = (m: THREE.Matrix4) => new THREE.Vector3(x, 0, -y).applyMatrix4(m);
					expect(at(expected).distanceTo(at(now[face]))).toBeLessThan(1e-9);
				}
			}
		}
	});

	it('step 7 turns every wing piece 90 degrees against its keel, the two wings opposite ways', () => {
		for (const side of ['left', 'right']) {
			const keel = normal(`body-${side}`, 7);
			for (const wing of pieces(`wing-${side}`))
				expect(Math.abs(normal(wing, 7).dot(keel))).toBeLessThan(1e-9);
		}
		// they open apart: the wing tips (the sheet's bottom corners) end far from each other
		const tipL = where('body-left~wing-left', 'BL', 7);
		const tipR = where('body-right~wing-right', 'BR', 7);
		expect(tipL.distanceTo(tipR)).toBeGreaterThan(1);
	});

	it('finished: keel upright, both wings nearly level on either side, above the ground at every stage', () => {
		expect(Math.abs(normal('body-left', 7).y)).toBeLessThan(1e-9); // the keel stands
		// the wings lie nearly level: the wing line slants 11.25 degrees off the keel from the
		// nose, so they tilt as much (cos 11.25 = 0.98)
		for (const wing of ['body-left~wing-left', 'body-right~wing-right'])
			expect(Math.abs(normal(wing, 7).y)).toBeGreaterThan(0.97);
		for (const T of [6, 6.25, 6.5, 6.75, 7]) {
			const ps = corners(model, T);
			expect(Math.min(...ps.map((p) => p.y))).toBeGreaterThan(-0.05);
		}
		// the wing tips (the bottom corners) on either side of the keel
		const tipL = where('body-left~wing-left', 'BL', 7);
		const tipR = where('body-right~wing-right', 'BR', 7);
		const keel = where('body-left', 'C0', 7);
		expect(Math.sign(tipL.x - keel.x)).toBe(-Math.sign(tipR.x - keel.x));
	});
});

describe('fold-through', () => {
	const base = {
		format: 'immersion-fold',
		version: 2,
		name: 'square',
		points: { a: [0, 0], b: [2, 0], c: [2, 2], d: [0, 2] },
		faces: { sheet: { points: ['a', 'b', 'c', 'd'], base: true } },
		folds: [],
		steps: [
			{
				actions: [
					{
						do: 'fold-through',
						id: 'half',
						line: [
							[1, -1],
							[1, 3]
						],
						moves: [2, 1],
						direction: 'valley',
						angle: 90
					}
				]
			}
		]
	};

	it('splits a single sheet along the line and turns the moving half', () => {
		const result = parseFoldModel(base);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		const { faces, folds, steps } = result.model;
		expect(Object.keys(faces).sort()).toEqual(['sheet', 'sheet~half']);
		expect(folds).toHaveLength(1);
		expect(folds[0]).toMatchObject({ fixed: 'sheet', moving: 'sheet~half', angle: 90 });
		expect(steps[0].actions).toEqual([{ do: 'fold', folds: [folds[0].id] }]);
	});

	it('refuses to move the base face, and a line that does not cross it from the moving side', () => {
		const wrong = structuredClone(base);
		wrong.steps[0].actions[0].line = [
			[3, -1],
			[3, 3]
		]; // right of the sheet: all of it moves
		wrong.steps[0].actions[0].moves = [0, 1];
		const result = parseFoldModel(wrong);
		expect(!result.ok && result.errors.join()).toContain('the base face sheet would move');
	});
});
