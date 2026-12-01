// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-01
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// Compiles a model's `fold-through` actions into plain folds the viewer already builds
// (foldModel.ts). A fold-through is a fold the way a person makes it: a line on the folded
// stack, the side that moves, through every layer it crosses (or the layers of the faces it
// names). Written by hand that means mirroring the line into every layer's own sheet
// coordinates, splitting each face it crosses and hanging every piece on the right parent --
// this does it:
//   1. where every face lies before the step: a 2D map from its sheet coordinates onto the
//      base face's plane (a reflection per flat fold already closed); the stack must be flat
//   2. the line in each face's own coordinates: the face's corners mapped, split by the line
//      into a staying and a moving piece (the moving one is named <face>~<action id>)
//   3. every fold rebuilt on its pieces: a piece that keeps part of its fold edge keeps that
//      fold (on the sub-edge); a piece that keeps none hangs on its twin by a new fold along
//      the line -- the moving piece turns, a staying piece turns back (stays where it is)
//   4. the action becomes a fold action of those new folds; actions naming an old fold now
//      name all its pieces' folds
// Pure: no three.js. Tested in foldModel.spec.ts (the plane's wings).
import type {
	FoldDef,
	FoldDirection,
	FoldModel,
	Point2,
	StepAction,
	StepDef
} from '$lib/origami/foldFormat';

type ThroughAction = Extract<StepAction, { do: 'fold-through' }>;
// x' = a x + b y + c, y' = d x + e y + f
type Affine = [number, number, number, number, number, number];

const EPS = 1e-9;
const SAME_POINT = 1e-7;
const IDENTITY: Affine = [1, 0, 0, 0, 1, 0];

const map = (m: Affine, [x, y]: Point2): Point2 => [
	m[0] * x + m[1] * y + m[2],
	m[3] * x + m[4] * y + m[5]
];
/** m after n (n first). */
const compose = (m: Affine, n: Affine): Affine => [
	m[0] * n[0] + m[1] * n[3],
	m[0] * n[1] + m[1] * n[4],
	m[0] * n[2] + m[1] * n[5] + m[2],
	m[3] * n[0] + m[4] * n[3],
	m[3] * n[1] + m[4] * n[4],
	m[3] * n[2] + m[4] * n[5] + m[5]
];
/** The reflection in the line through p and q. */
function reflection(p: Point2, q: Point2): Affine {
	const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
	const [dx, dy] = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
	const [a, b, d, e] = [2 * dx * dx - 1, 2 * dx * dy, 2 * dx * dy, 2 * dy * dy - 1];
	return [a, b, p[0] - a * p[0] - b * p[1], d, e, p[1] - d * p[0] - e * p[1]];
}
/** Whether a face mapped by m shows its back where the base shows its front. */
const mirrored = (m: Affine) => m[0] * m[4] - m[1] * m[3] < 0;
const flip = (d: FoldDirection): FoldDirection => (d === 'valley' ? 'mountain' : 'valley');

/** The step (1-based) each fold is folded in, from the fold actions. */
function foldSteps(steps: StepDef[]): Map<string, number> {
	const out = new Map<string, number>();
	steps.forEach((s, i) => {
		for (const a of s.actions) if (a.do === 'fold') for (const id of a.folds) out.set(id, i + 1);
	});
	return out;
}

interface Before {
	/** sheet -> the base face's plane */
	places: Map<string, Affine>;
	/** height above the base face's plane, in layer gaps (the flat folds' lifts) */
	heights: Map<string, number>;
	/** folds between the face and the base */
	depths: Map<string, number>;
}

/** Where every face lies before step s, on the base face's plane, and how high; an error when
 *  a fold closed before it is not flat (the stack is not one plane). */
function placesBefore(model: FoldModel, s: number): Before | string {
	const folded = foldSteps(model.steps);
	const children = new Map<string, FoldDef[]>();
	for (const f of model.folds) children.set(f.fixed, [...(children.get(f.fixed) ?? []), f]);
	const base = Object.keys(model.faces).find((n) => model.faces[n].base)!;
	const places = new Map<string, Affine>([[base, IDENTITY]]);
	const heights = new Map<string, number>([[base, 0]]);
	const depths = new Map<string, number>([[base, 0]]);
	const todo = [base];
	while (todo.length) {
		const face = todo.pop()!;
		for (const f of children.get(face) ?? []) {
			const step = folded.get(f.id);
			const closed = step !== undefined && step < s;
			if (closed && f.angle !== 180)
				return `fold ${f.id} (step ${step}) is not flat: a fold-through needs the stack lying flat`;
			const [a, b] = f.line.map((p) => model.points[p]);
			const parent = places.get(face)!;
			places.set(f.moving, closed ? compose(parent, reflection(a, b)) : parent);
			// a flat fold lifts the face off its parent, towards the parent's front (valley) or
			// back (mountain); the parent's front faces the base's back when it is mirrored
			const up = (f.direction === 'valley' ? 1 : -1) * (mirrored(parent) ? -1 : 1);
			const lift = closed && f.type === 'flat' ? up * f.layers : 0;
			heights.set(f.moving, heights.get(face)! + lift);
			depths.set(f.moving, depths.get(face)! + 1);
			todo.push(f.moving);
		}
	}
	return { places, heights, depths };
}

/** Compiles every fold-through action; the result has only fold, crease, flip and place. */
export function compileFoldThrough(
	model: FoldModel
): { ok: true; model: FoldModel } | { ok: false; errors: string[] } {
	if (!model.steps.some((s) => s.actions.some((a) => a.do === 'fold-through')))
		return { ok: true, model };
	const work: FoldModel = structuredClone(model);
	const origin = new Map(Object.keys(work.faces).map((n) => [n, n])); // piece -> its first face
	const errors: string[] = [];

	/** The name of a point at these coordinates: an existing one, or a new one. */
	function pointAt(p: Point2): string {
		for (const [name, q] of Object.entries(work.points))
			if (Math.hypot(p[0] - q[0], p[1] - q[1]) < SAME_POINT) return name;
		let k = 1;
		while (`x${k}` in work.points) k++;
		work.points[`x${k}`] = [p[0] + 0, p[1] + 0];
		return `x${k}`;
	}

	/** Whether point u lies on the segment a-b (sheet coordinates). */
	function onSegment(u: string, a: string, b: string): boolean {
		const [P, A, B] = [work.points[u], work.points[a], work.points[b]];
		const [dx, dy] = [B[0] - A[0], B[1] - A[1]];
		const len2 = dx * dx + dy * dy;
		const cross = (P[0] - A[0]) * dy - (P[1] - A[1]) * dx;
		const t = ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / len2;
		return Math.abs(cross) / Math.sqrt(len2) < SAME_POINT && t > -EPS && t < 1 + EPS;
	}

	work.steps.forEach((step, s0) => {
		const s = s0 + 1;
		step.actions = step.actions.map((action) => {
			if (action.do !== 'fold-through' || errors.length) return action;
			const result = foldThrough(action, s);
			if (typeof result === 'string') {
				errors.push(`step ${s}, fold-through ${action.id}: ${result}`);
				return action;
			}
			return { do: 'fold', folds: result };
		});
	});

	/** One fold-through in step s: splits the faces, rebuilds the folds; the new folds' ids. */
	function foldThrough(action: ThroughAction, s: number): string[] | string {
		const before = placesBefore(work, s);
		if (typeof before === 'string') return before;
		const { places, heights, depths } = before;
		const [p0, p1] = action.line;
		const side = (q: Point2) =>
			((p1[0] - p0[0]) * (q[1] - p0[1]) - (p1[1] - p0[1]) * (q[0] - p0[0])) /
			Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
		const movingSign = Math.sign(side(action.moves));
		if (!movingSign) return 'the point `moves` lies on the line';
		const through = new Set(action.through ?? Object.keys(work.faces).map((n) => origin.get(n)!));

		// 1-2: each face in the fold staying, moving or split
		const moving = new Map<string, boolean>(); // piece -> moves
		const twin = new Map<string, { other: string; line: [string, string] }>();
		for (const name of Object.keys(work.faces)) {
			const face = work.faces[name];
			if (!through.has(origin.get(name)!)) {
				moving.set(name, false);
				continue;
			}
			const m = places.get(name)!;
			const d = face.points.map((p) => movingSign * side(map(m, work.points[p])));
			if (d.every((v) => v <= EPS)) {
				moving.set(name, false);
				continue;
			}
			if (d.every((v) => v >= -EPS)) {
				if (face.base) return `the base face ${name} would move: put \`moves\` on its other side`;
				moving.set(name, true);
				continue;
			}
			const stay: string[] = [];
			const move: string[] = [];
			const cut: string[] = [];
			face.points.forEach((p, i) => {
				const j = (i + 1) % face.points.length;
				if (d[i] > EPS) move.push(p);
				else if (d[i] < -EPS) stay.push(p);
				else (move.push(p), stay.push(p), cut.push(p));
				if ((d[i] > EPS && d[j] < -EPS) || (d[i] < -EPS && d[j] > EPS)) {
					const t = d[i] / (d[i] - d[j]);
					const [A, B] = [work.points[p], work.points[face.points[j]]];
					const x = pointAt([A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])]);
					move.push(x);
					stay.push(x);
					cut.push(x);
				}
			});
			if (cut.length !== 2) return `face ${name} is not convex where the line crosses it`;
			const piece = `${name}~${action.id}`;
			work.faces[name] = { ...face, points: stay };
			work.faces[piece] = { points: move };
			origin.set(piece, origin.get(name)!);
			moving.set(name, false);
			moving.set(piece, true);
			const line: [string, string] = [cut[0], cut[1]];
			twin.set(name, { other: piece, line });
			twin.set(piece, { other: name, line });
		}

		// 3: every fold on its pieces' sub-edges
		const edges = (face: string) =>
			work.faces[face].points.map((p, i, all) => [p, all[(i + 1) % all.length]] as const);
		const piecesOf = (face: string) =>
			twin.has(face) && !face.includes(`~${action.id}`) ? [face, twin.get(face)!.other] : [face];
		const folds: FoldDef[] = [];
		const renamed = new Map<string, string[]>();
		const hung = new Set<string>();
		for (const fold of work.folds) {
			const [a, b] = fold.line;
			const ids: string[] = [];
			for (const child of piecesOf(fold.moving))
				for (const [u, v] of edges(child)) {
					if (!onSegment(u, a, b) || !onSegment(v, a, b)) continue;
					const parent = piecesOf(fold.fixed).find((p) =>
						edges(p).some(([x, y]) => (x === u && y === v) || (x === v && y === u))
					);
					if (!parent) continue;
					if (moving.get(parent) !== moving.get(child))
						return `face ${origin.get(child)} would tear from ${origin.get(parent)}: name both in \`through\`, or neither`;
					const id = ids.length ? `${fold.id}~${action.id}` : fold.id;
					folds.push({ ...fold, id, line: [u, v], fixed: parent, moving: child });
					ids.push(id);
					hung.add(child);
				}
			renamed.set(fold.id, ids);
		}
		// pieces without a part of their fold edge hang on their twin, along the line. Every one
		// of them turns about the same line in space: at the height of the lowest layer it goes
		// through (the split face nearest the base) -- each layer's own copy of the line lies a
		// few gaps off it, and turning about such parallel lines would shift the layers apart
		const split = [...twin.keys()].filter((n) => heights.has(n));
		const lead = split.reduce((a, b) => (depths.get(b)! < depths.get(a)! ? b : a), split[0]);
		const axisHeight = heights.get(lead) ?? 0;
		const added: string[] = [];
		for (const [piece, { other, line }] of twin) {
			if (hung.has(piece) || work.faces[piece].base) continue;
			// both pieces lie where their face lay (the staying piece kept the face's name)
			const face = places.has(piece) ? piece : other;
			const place = places.get(face)!;
			const local = mirrored(place) ? flip(action.direction) : action.direction;
			// the shared line, from the twin's own plane: in its frame +y is its front
			const axisLift = (axisHeight - heights.get(face)!) * (mirrored(place) ? -1 : 1);
			const id = `${action.id}~${piece}`;
			folds.push({
				id,
				line,
				fixed: other,
				moving: piece,
				// the moving piece turns towards `direction`; a staying one hung on its moving twin
				// turns back by the same angle -- it lies on the other side of the line, so turning
				// back lifts it towards the same side the twin went: the same direction
				direction: local,
				angle: action.angle,
				type: 'hinge',
				layers: 1,
				...(axisLift ? { axisLift } : {})
			});
			added.push(id);
		}
		work.folds = folds;
		for (const name of Object.keys(work.faces))
			if (!work.faces[name].base && folds.filter((f) => f.moving === name).length !== 1)
				return `face ${name} is not hung on exactly one fold after the split`;

		// 4: actions naming an old fold now name its pieces' folds
		for (const st of work.steps)
			for (const a of st.actions)
				if (a.do === 'fold' || a.do === 'crease')
					a.folds = a.folds.flatMap((id) => renamed.get(id) ?? [id]);
		return added;
	}

	if (errors.length) return { ok: false, errors };
	return { ok: true, model: work };
}
