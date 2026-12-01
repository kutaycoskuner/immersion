// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-01
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// Builds a fold model (foldFormat.ts) in three.js and folds it: the sheet lies on the ground
// (2D (x, y) -> 3D (x, 0, -y), the front facing up), every face hangs in a frame that turns
// about its fold line inside its fixed face's frame -- a hinge tree as in cubeNet.ts, but read
// from the file. setProgress(net, T) runs the steps one after another: T = 0 flat, T = 1 step
// 1 done, ..., T = number of steps finished. A step's actions: fold (the fold closes), crease
// (it closes and opens again, and its crease line stays drawn -- a person's reference), flip
// (the whole piece turns over), place (the finished piece's pose); flips and the pose turn
// the `pose` group above the hinge tree, about the sheet's centre. A crease line is drawn only
// once it is made; the outline shows only the sheet's own edges. A flat fold (180 degrees)
// also lifts its face a hair (LAYER_GAP) off its fixed face, to the side it folds to, so
// stacked layers keep their order and do not flicker in one plane. Pure: no rendering, no
// DOM; the scene (OrigamiScene.svelte) gives the materials. Tested in foldModel.spec.ts.
import * as THREE from 'three';
import { easeInOut } from '$lib/origami/cubeNet';
import {
	stepCount,
	type FoldDef,
	type FoldModel,
	type Point2,
	type StepAction
} from '$lib/origami/foldFormat';

// how far a flat-folded face lies off the face it was folded onto (sheet units); small enough
// not to be seen as a gap, big enough for the depth buffer to keep the layers apart
export const LAYER_GAP = 0.004;

/** A point of the flat sheet on the ground; the sheet's front faces up (+y). */
export function sheetToWorld([x, y]: Point2): THREE.Vector3 {
	return new THREE.Vector3(x, 0, -y);
}

export interface FaceParts {
	/** The face's frame: its transform folds the face and every face hinged on it. */
	frame: THREE.Object3D;
	/** The front (the sheet's upper side) and the back, each with its own material. */
	front: THREE.Mesh;
	back: THREE.Mesh;
	/** The sheet's own edges of this face (its creases are drawn by their folds). */
	outline: THREE.LineSegments;
}

export interface FoldNet {
	model: FoldModel;
	/** Placed by the scene (centred on the ground). */
	root: THREE.Group;
	/** Under root, above the hinge tree: flips and the final pose turn it. */
	pose: THREE.Object3D;
	faces: Record<string, FaceParts>;
	steps: number;
	/** Each fold with its line in sheet coordinates and its signed full angle (radians). */
	hinges: {
		fold: FoldDef;
		frame: THREE.Object3D;
		a: THREE.Vector3;
		axis: THREE.Vector3;
		full: number;
		/** Flat folds: the lift off the fixed face at the end of the fold (+y: onto its front,
		 *  -y: onto its back); 0 for a hinge. */
		lift: number;
		/** The step that folds it, if any; the steps that crease it (fold and open again). */
		foldStep: number | undefined;
		creaseSteps: number[];
		/** Its crease line, in the fixed face's frame; shown once it is made. */
		crease: THREE.LineSegments;
	}[];
	/** The flips and the final pose, with their steps, in order. */
	poses: { step: number; action: Extract<StepAction, { do: 'flip' | 'place' }> }[];
	/** The sheet's centre on the ground: flips and the pose turn about it. */
	centre: THREE.Vector3;
}

/**
 * A face's polygon as geometry on the ground, with UVs spanning the face's bounding square
 * (so a label texture sits centred on it); `mirror` flips U for the back side, so text on
 * the back reads the right way round too.
 */
function faceGeometry(corners: Point2[], mirror: boolean): THREE.BufferGeometry {
	const shape = new THREE.Shape(corners.map(([x, y]) => new THREE.Vector2(x, y)));
	const geometry = new THREE.ShapeGeometry(shape);
	const xs = corners.map((c) => c[0]);
	const ys = corners.map((c) => c[1]);
	const [cx, cy] = [
		(Math.min(...xs) + Math.max(...xs)) / 2,
		(Math.min(...ys) + Math.max(...ys)) / 2
	];
	const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
	const position = geometry.getAttribute('position');
	const uv = geometry.getAttribute('uv');
	for (let i = 0; i < position.count; i++) {
		const u = (position.getX(i) - cx) / size + 0.5;
		uv.setXY(i, mirror ? 1 - u : u, (position.getY(i) - cy) / size + 0.5);
	}
	geometry.rotateX(-Math.PI / 2); // (x, y, 0) -> (x, 0, -y), normal +z -> +y
	return geometry;
}

/** "a|b" for an edge, the same in either direction. */
const edgeKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

// the crease lines and the sheet's outline
const LINE_COLOR = '#1b1b1b';
const CREASE_COLOR = '#3a3a3a';
const CREASE_LIFT = 0.0015; // drawn just off both sides of the paper

/**
 * Builds the model's hinge tree.
 *
 * Args:
 *   model: a checked model (parseFoldModel).
 *   makeMaterials: front and back material of a face; single-sided (the back mesh draws
 *     its material on BackSide).
 */
export function buildFoldNet(
	model: FoldModel,
	makeMaterials: (face: string) => { front: THREE.Material; back: THREE.Material }
): FoldNet {
	const root = new THREE.Group();
	const pose = new THREE.Object3D();
	pose.matrixAutoUpdate = false; // set by setProgress (flip, place)
	root.add(pose);
	const faces: Record<string, FaceParts> = {};
	const hinges: FoldNet['hinges'] = [];
	const foldOf = new Map(model.folds.map((f) => [f.moving, f]));
	const corners = (face: string) => model.faces[face].points.map((p) => model.points[p]);
	// every fold line is a crease: not drawn until it is made (creased or folded)
	const creaseEdges = new Set(model.folds.map((f) => edgeKey(...f.line)));

	// when each fold is folded, and when it is creased (fold and open again)
	const foldStep = new Map<string, number>();
	const creaseSteps = new Map<string, number[]>();
	const poses: FoldNet['poses'] = [];
	model.steps.forEach((step, i) => {
		for (const action of step.actions) {
			if (action.do === 'fold') for (const id of action.folds) foldStep.set(id, i + 1);
			else if (action.do === 'crease')
				for (const id of action.folds) creaseSteps.set(id, [...(creaseSteps.get(id) ?? []), i + 1]);
			else if (action.do === 'flip' || action.do === 'place') poses.push({ step: i + 1, action });
			// fold-through never reaches here: parseFoldModel compiles it into folds
		}
	});

	function addFace(name: string, parent: THREE.Object3D) {
		const frame = new THREE.Object3D();
		frame.matrixAutoUpdate = false; // set by setProgress
		parent.add(frame);

		const { front: frontMaterial, back: backMaterial } = makeMaterials(name);
		const front = new THREE.Mesh(faceGeometry(corners(name), false), frontMaterial);
		const back = new THREE.Mesh(faceGeometry(corners(name), true), backMaterial);
		backMaterial.side = THREE.BackSide;
		front.name = name;
		back.name = `${name}-back`;
		// the outline: only the edges of the sheet itself (a crease is drawn once it is made)
		const points = model.faces[name].points;
		const edges = points.flatMap((p, i) => {
			const q = points[(i + 1) % points.length];
			return creaseEdges.has(edgeKey(p, q)) ? [] : [p, q].map((n) => sheetToWorld(model.points[n]));
		});
		const outline = new THREE.LineSegments(
			new THREE.BufferGeometry().setFromPoints(edges),
			new THREE.LineBasicMaterial({ color: LINE_COLOR })
		);
		frame.add(front, back, outline);
		faces[name] = { frame, front, back, outline };

		const fold = foldOf.get(name);
		if (fold) {
			const a = sheetToWorld(model.points[fold.line[0]]);
			const b = sheetToWorld(model.points[fold.line[1]]);
			const axis = b.clone().sub(a).normalize();
			// where it turns: on the fold line, or (a fold-through's) a few gaps off it, on the
			// one line every layer of that fold turns about
			const pivot = a.clone().add(new THREE.Vector3(0, (fold.axisLift ?? 0) * LAYER_GAP, 0));
			// valley turns the moving face up (+y): find which way round that is for this side
			const centre = corners(name)
				.map(sheetToWorld)
				.reduce((sum, p) => sum.add(p), new THREE.Vector3())
				.divideScalar(corners(name).length);
			const lifts = new THREE.Vector3().crossVectors(axis, centre.sub(a)).y > 0;
			const sign = (lifts ? 1 : -1) * (fold.direction === 'valley' ? 1 : -1);
			const lift =
				fold.type === 'flat' ? (fold.direction === 'valley' ? 1 : -1) * LAYER_GAP * fold.layers : 0;
			// the crease line, on both sides of the fixed face along the fold line
			const up = new THREE.Vector3(0, CREASE_LIFT, 0);
			const crease = new THREE.LineSegments(
				new THREE.BufferGeometry().setFromPoints([
					a.clone().add(up),
					b.clone().add(up),
					a.clone().sub(up),
					b.clone().sub(up)
				]),
				new THREE.LineBasicMaterial({ color: CREASE_COLOR })
			);
			crease.visible = false;
			parent.add(crease); // in the fixed face's frame: it stays with the fixed face
			hinges.push({
				fold,
				frame,
				a: pivot,
				axis,
				full: sign * THREE.MathUtils.degToRad(fold.angle),
				lift,
				foldStep: foldStep.get(fold.id),
				creaseSteps: creaseSteps.get(fold.id) ?? [],
				crease
			});
		}
		for (const child of model.folds.filter((f) => f.fixed === name)) addFace(child.moving, frame);
	}

	const base = Object.keys(model.faces).find((name) => model.faces[name].base)!;
	addFace(base, pose);

	// flips and the final pose turn about the sheet's centre
	const all = Object.values(model.points);
	const xs = all.map((p) => p[0]);
	const ys = all.map((p) => p[1]);
	const centre = sheetToWorld([
		(Math.min(...xs) + Math.max(...xs)) / 2,
		(Math.min(...ys) + Math.max(...ys)) / 2
	]);

	const net: FoldNet = { model, root, pose, faces, steps: stepCount(model), hinges, poses, centre };
	setProgress(net, 0);
	return net;
}

// the sheet's axes in the world: x stays x, y (bottom to top) runs along -z, z (out of the
// front) is up
const SHEET_AXES = {
	x: new THREE.Vector3(1, 0, 0),
	y: new THREE.Vector3(0, 0, -1),
	z: new THREE.Vector3(0, 1, 0)
};

/** How far a fold is closed at T: its fold step eases 0 -> 1; a crease step closes it and
 *  opens it again (0 -> 1 -> 0); before and between them it is open. */
function closed(T: number, foldStep: number | undefined, creaseSteps: number[]): number {
	let f = foldStep ? easeInOut(T - (foldStep - 1)) : 0;
	for (const c of creaseSteps) {
		const p = T - (c - 1);
		if (p > 0 && p < 1) f = Math.max(f, easeInOut(p < 0.5 ? 2 * p : 2 - 2 * p));
	}
	return f;
}

/** Folds the net to T: 0 flat, k = the first k steps done; each step eased on its own. */
export function setProgress(net: FoldNet, T: number) {
	const toOrigin = new THREE.Matrix4();
	const rotate = new THREE.Matrix4();
	const back = new THREE.Matrix4();
	const lifted = new THREE.Matrix4();
	for (const { frame, a, axis, full, lift, foldStep, creaseSteps, crease } of net.hinges) {
		const p = closed(T, foldStep, creaseSteps);
		// about the fold line: move the line to the origin, turn, move back; a flat fold then
		// lifts the face off its fixed face (in the fixed face's frame, +y is its front)
		toOrigin.makeTranslation(-a.x, -a.y, -a.z);
		rotate.makeRotationAxis(axis, full * p);
		back.makeTranslation(a.x, a.y, a.z);
		lifted.makeTranslation(0, lift * p, 0);
		frame.matrix.copy(lifted).multiply(back).multiply(rotate).multiply(toOrigin);
		frame.matrixWorldNeedsUpdate = true;
		// the crease shows once it is made: half way through its crease step (folded closed,
		// pressed), or as soon as its fold starts
		const creased = creaseSteps.some((c) => T >= c - 0.5);
		crease.visible = creased || (foldStep !== undefined && T > foldStep - 1);
	}

	// the whole piece: flips and the final pose, in step order, about the sheet's centre
	const m = new THREE.Matrix4();
	const c = net.centre;
	for (const { step, action } of net.poses) {
		const p = easeInOut(T - (step - 1));
		if (p === 0) continue;
		const turn = new THREE.Matrix4();
		let up = 0;
		if (action.do === 'flip') turn.makeRotationAxis(SHEET_AXES[action.axis], Math.PI * p);
		else if (action.do === 'place') {
			// the three turns only say where it ends; on the way it turns along the shortest
			// path (a quaternion slerp), so no turn can swallow another (no gimbal lock)
			const r = (axis: 'x' | 'y' | 'z') =>
				new THREE.Matrix4().makeRotationAxis(
					SHEET_AXES[axis],
					THREE.MathUtils.degToRad(action.turn[axis])
				);
			const end = new THREE.Quaternion().setFromRotationMatrix(
				r('z').multiply(r('y')).multiply(r('x'))
			);
			turn.makeRotationFromQuaternion(new THREE.Quaternion().slerp(end, p));
			up = action.lift * p;
		}
		const M = new THREE.Matrix4()
			.makeTranslation(c.x, c.y + up, c.z)
			.multiply(turn)
			.multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));
		m.premultiply(M);
	}
	net.pose.matrix.copy(m);
	net.pose.matrixWorldNeedsUpdate = true;
}
