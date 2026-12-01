// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-01
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The fold model file format ("immersion-fold", JSON, version 2) and its loader: a flat sheet
// as named 2D points and polygon faces, the folds it can make -- each a line (two points),
// the face that stays and the face that turns, valley or mountain, the angle -- and the steps
// a person follows, each a list of actions done together: fold (the folds close), crease
// (fold and open again: the reference line a person makes first), flip (turn the paper
// over), place (the finished piece's pose), fold-through (a line on the folded stack through
// its layers, compiled into plain folds by foldThrough.ts). parseFoldModel first brings an
// older file up to
// the current version (the chain in foldVersions.ts, with notes on what it changed), then
// checks everything a broken file could get wrong and returns every problem it finds, never
// throwing, so a file dropped on the page explains itself. Format reference:
// documentation/origami-page.md; examples: static/origami/*.json. Building and folding the
// 3D model: foldModel.ts.
import { CURRENT_VERSION, FORMAT, upgradeFoldData } from '$lib/origami/foldVersions';
import { compileFoldThrough } from '$lib/origami/foldThrough';

export type Point2 = [number, number];
export type FoldDirection = 'valley' | 'mountain';

/** hinge: rigid faces turn about a shared edge (polyhedra). flat: a 180-degree fold that lays
 *  the moving face onto its fixed face (paper); it is lifted a hair off it, so the two layers
 *  do not flicker in the same plane. A crease through several layers is written as one flat
 *  fold per layer, on that layer's own segment of the crease (documentation/origami-page.md). */
export type FoldType = 'hinge' | 'flat';
export const SUPPORTED_TYPES: FoldType[] = ['hinge', 'flat'];
const MAX_LAYERS = 16; // a flat fold's `layers`: far more than a paper stack ever needs

export interface FaceDef {
	/** Corner point names, counter-clockwise seen from the front of the sheet. */
	points: string[];
	/** The face that stays on the ground; exactly one. */
	base?: boolean;
}

export interface FoldDef {
	id: string;
	/** The fold line: two point names, an edge shared by `fixed` and `moving`. */
	line: [string, string];
	fixed: string;
	moving: string;
	/** valley: the moving face turns up, towards the front of the sheet; mountain: away. */
	direction: FoldDirection;
	/** How far the moving face turns, in degrees: 0 flat, 180 folded flat onto `fixed`. */
	angle: number;
	type: FoldType;
	/** Flat folds: how many layer gaps the face lands off its fixed face (default 1); more
	 *  when it must clear layers already lying there, 0 for a part that stays level with its
	 *  neighbour (it only turns back). */
	layers: number;
	/** Not in files: set by the fold-through compiler (foldThrough.ts). How many layer gaps the
	 *  turning line lies off the fixed face's plane (+: its front), so every layer of a
	 *  fold-through turns about one line. */
	axisLift?: number;
}

/** An axis of the sheet: x left to right, y bottom to top, z out of its front. */
export type SheetAxis = 'x' | 'y' | 'z';

/** What a step does; the actions of one step happen together. */
export type StepAction =
	/** these folds close (each fold is folded by one action at most) */
	| { do: 'fold'; folds: string[] }
	/** these folds close and open again: the crease line stays on the paper as a reference */
	| { do: 'crease'; folds: string[] }
	/** the whole piece turns over, 180 degrees about a line of the sheet through its centre */
	| { do: 'flip'; axis: 'x' | 'y' }
	/** the finished piece's pose: turned about the sheet's axes (degrees), lifted (units) */
	| { do: 'place'; turn: Record<SheetAxis, number>; lift: number }
	/** a fold the way a person makes it: a line on the folded stack (in the base face's
	 *  coordinates), the side that moves (`moves`, a point on it), through every layer it
	 *  crosses -- or the layers of the faces named in `through`. Compiled into plain folds by
	 *  foldThrough.ts when the file is loaded; a hinge (angle below 180) for now */
	| {
			do: 'fold-through';
			id: string;
			line: [Point2, Point2];
			moves: Point2;
			direction: FoldDirection;
			angle: number;
			through?: string[];
	  };

export interface StepDef {
	label?: string;
	actions: StepAction[];
}

export interface FoldModel {
	format: 'immersion-fold';
	version: typeof CURRENT_VERSION;
	name: string;
	unit?: string;
	points: Record<string, Point2>;
	faces: Record<string, FaceDef>;
	folds: FoldDef[];
	steps: StepDef[];
}

/** notes: what the version chain changed in an older file (none for a current one); from:
 *  the file's own version. */
export type ParseResult =
	| { ok: true; model: FoldModel; from: number; notes: string[] }
	| { ok: false; errors: string[] };

const isObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);

/** Signed area of a polygon: positive when its corners run counter-clockwise. */
export function signedArea(points: Point2[]): number {
	let sum = 0;
	for (let i = 0; i < points.length; i++) {
		const [x1, y1] = points[i];
		const [x2, y2] = points[(i + 1) % points.length];
		sum += x1 * y2 - x2 * y1;
	}
	return sum / 2;
}

/** true when a and b are neighbouring corners of the face (either order). */
function isEdgeOf(face: FaceDef, a: string, b: string): boolean {
	const n = face.points.length;
	return face.points.some((p, i) => {
		const q = face.points[(i + 1) % n];
		return (p === a && q === b) || (p === b && q === a);
	});
}

/**
 * Checks a parsed JSON value against the format and returns the model or every problem.
 *
 * Args:
 *   data: the result of JSON.parse (anything).
 */
export function parseFoldModel(input: unknown): ParseResult {
	if (isObject(input) && input.format !== FORMAT)
		return {
			ok: false,
			errors: [`format must be "${FORMAT}", is ${JSON.stringify(input.format)}`]
		};
	const upgraded = upgradeFoldData(input);
	if (!upgraded.ok) return upgraded;
	const { data, from, notes } = upgraded;
	const errors: string[] = [];
	if (typeof data.name !== 'string' || !data.name) errors.push('name is missing');

	// points
	const points: Record<string, Point2> = {};
	if (!isObject(data.points)) errors.push('points must be an object of name: [x, y]');
	else
		for (const [name, value] of Object.entries(data.points)) {
			if (Array.isArray(value) && value.length === 2 && value.every((v) => Number.isFinite(v)))
				points[name] = value as Point2;
			else errors.push(`point ${name}: must be [x, y] with two numbers`);
		}

	// faces
	const faces: Record<string, FaceDef> = {};
	if (!isObject(data.faces)) errors.push('faces must be an object of name: { points: [...] }');
	else
		for (const [name, value] of Object.entries(data.faces)) {
			if (!isObject(value) || !Array.isArray(value.points) || value.points.length < 3) {
				errors.push(`face ${name}: needs points, at least 3`);
				continue;
			}
			const missing = value.points.filter((p) => typeof p !== 'string' || !(p in points));
			if (missing.length) {
				errors.push(`face ${name}: unknown points ${missing.join(', ')}`);
				continue;
			}
			const corners = (value.points as string[]).map((p) => points[p]);
			if (signedArea(corners) <= 0)
				errors.push(`face ${name}: corners must run counter-clockwise (seen from the front)`);
			faces[name] = { points: value.points as string[], base: value.base === true };
		}
	const bases = Object.keys(faces).filter((name) => faces[name].base);
	if (Object.keys(faces).length && bases.length !== 1)
		errors.push(
			`exactly one face must be the base, found ${bases.length}${bases.length ? ` (${bases.join(', ')})` : ''}`
		);

	// folds
	const folds: FoldDef[] = [];
	if (!Array.isArray(data.folds)) errors.push('folds must be a list');
	else
		data.folds.forEach((value, index) => {
			const where =
				isObject(value) && typeof value.id === 'string' ? `fold ${value.id}` : `fold #${index + 1}`;
			if (!isObject(value)) return void errors.push(`${where}: must be an object`);
			const problems: string[] = [];
			const type = value.type ?? 'hinge';
			if (type !== 'hinge' && type !== 'flat')
				problems.push(`type must be hinge or flat, is ${JSON.stringify(type)}`);
			else if (!SUPPORTED_TYPES.includes(type as FoldType))
				problems.push(`type ${type} is not supported yet`);
			const line = value.line;
			if (
				!Array.isArray(line) ||
				line.length !== 2 ||
				!line.every((p) => typeof p === 'string' && p in points)
			)
				problems.push('line must be two known point names');
			for (const key of ['fixed', 'moving'] as const)
				if (typeof value[key] !== 'string' || !((value[key] as string) in faces))
					problems.push(`${key} must be a known face`);
			if (value.direction !== 'valley' && value.direction !== 'mountain')
				problems.push('direction must be valley or mountain');
			if (typeof value.angle !== 'number' || value.angle < 0 || value.angle > 180)
				problems.push('angle must be a number from 0 to 180');
			else if (type === 'flat' && value.angle !== 180)
				problems.push(`a flat fold lays the face flat: angle must be 180, is ${value.angle}`);
			const layers = value.layers ?? 1;
			if (!Number.isInteger(layers) || (layers as number) < 0 || (layers as number) > MAX_LAYERS)
				problems.push(`layers must be a whole number from 0 to ${MAX_LAYERS}`);
			if (!problems.length) {
				const [a, b] = line as [string, string];
				for (const key of ['fixed', 'moving'] as const)
					if (!isEdgeOf(faces[value[key] as string], a, b))
						problems.push(`line ${a}-${b} is not an edge of the ${key} face ${value[key]}`);
			}
			if (problems.length) errors.push(...problems.map((p) => `${where}: ${p}`));
			else
				folds.push({
					id: typeof value.id === 'string' ? value.id : `fold-${index + 1}`,
					line: line as [string, string],
					fixed: value.fixed as string,
					moving: value.moving as string,
					direction: value.direction as FoldDirection,
					angle: value.angle as number,
					type: type as FoldType,
					layers: layers as number
				});
		});

	// the folds must form a tree from the base: every other face turns on exactly one fold
	if (bases.length === 1 && Array.isArray(data.folds) && !errors.length) {
		const parent = new Map<string, string>();
		for (const fold of folds) {
			if (fold.moving === bases[0]) errors.push(`fold ${fold.id}: the base face cannot move`);
			else if (parent.has(fold.moving))
				errors.push(`face ${fold.moving} moves on more than one fold`);
			else parent.set(fold.moving, fold.fixed);
		}
		for (const name of Object.keys(faces)) {
			if (name === bases[0]) continue;
			const seen = new Set<string>();
			let at: string | undefined = name;
			while (at && at !== bases[0] && !seen.has(at)) {
				seen.add(at);
				at = parent.get(at);
			}
			if (at !== bases[0]) errors.push(`face ${name} is not connected to the base by folds`);
		}
	}

	// steps: each a list of actions
	const steps: StepDef[] = [];
	const ids = new Set(folds.map((f) => f.id));
	const foldedBy = new Map<string, number>(); // fold id -> the step that folds it
	const throughIds = new Set<string>();
	if (!Array.isArray(data.steps) || !data.steps.length)
		errors.push('steps must be a list of at least one step');
	else
		data.steps.forEach((value, index) => {
			const where = `step ${index + 1}`;
			if (!isObject(value) || !Array.isArray(value.actions) || !value.actions.length)
				return void errors.push(`${where}: needs actions, at least one`);
			const actions: StepAction[] = [];
			value.actions.forEach((a, k) => {
				const at = `${where}, action ${k + 1}`;
				if (!isObject(a)) return void errors.push(`${at}: must be an object`);
				if (a.do === 'fold' || a.do === 'crease') {
					const list = Array.isArray(a.folds) ? a.folds : [];
					const unknown = list.filter((id) => typeof id !== 'string' || !ids.has(id));
					if (!list.length) errors.push(`${at}: ${a.do} needs folds, at least one`);
					if (unknown.length) errors.push(`${at}: unknown folds ${unknown.join(', ')}`);
					if (a.do === 'fold')
						for (const id of list as string[]) {
							if (foldedBy.has(id))
								errors.push(`${at}: fold ${id} is already folded in step ${foldedBy.get(id)}`);
							foldedBy.set(id, index + 1);
						}
					actions.push({ do: a.do, folds: list as string[] });
				} else if (a.do === 'flip') {
					if (a.axis !== 'x' && a.axis !== 'y') errors.push(`${at}: flip axis must be x or y`);
					else actions.push({ do: 'flip', axis: a.axis });
				} else if (a.do === 'place') {
					const turn = isObject(a.turn) ? a.turn : {};
					const value3 = (v: unknown) => (v === undefined ? 0 : v);
					const t = { x: value3(turn.x), y: value3(turn.y), z: value3(turn.z) };
					const lift = value3(a.lift);
					if (![t.x, t.y, t.z, lift].every((v) => Number.isFinite(v)))
						errors.push(`${at}: place turn x, y, z and lift must be numbers`);
					else
						actions.push({
							do: 'place',
							turn: t as Record<SheetAxis, number>,
							lift: lift as number
						});
				} else if (a.do === 'fold-through') {
					const point = (v: unknown) =>
						Array.isArray(v) && v.length === 2 && v.every((n) => Number.isFinite(n));
					const problems: string[] = [];
					if (typeof a.id !== 'string' || !a.id) problems.push('needs an id');
					else if (throughIds.has(a.id)) problems.push(`id ${a.id} is used twice`);
					if (!Array.isArray(a.line) || a.line.length !== 2 || !a.line.every(point))
						problems.push('line must be two points [x, y]');
					else if (a.line[0][0] === a.line[1][0] && a.line[0][1] === a.line[1][1])
						problems.push('line needs two different points');
					if (!point(a.moves)) problems.push('moves must be a point [x, y] on the side that moves');
					if (a.direction !== 'valley' && a.direction !== 'mountain')
						problems.push('direction must be valley or mountain');
					if (typeof a.angle !== 'number' || a.angle <= 0 || a.angle >= 180)
						problems.push('angle must be a number between 0 and 180 (a flat one is not built yet)');
					const through = a.through;
					if (
						through !== undefined &&
						(!Array.isArray(through) || through.some((f) => typeof f !== 'string' || !(f in faces)))
					)
						problems.push('through must be a list of known faces');
					if (problems.length) errors.push(...problems.map((p) => `${at}: fold-through ${p}`));
					else {
						throughIds.add(a.id as string);
						actions.push({
							do: 'fold-through',
							id: a.id as string,
							line: a.line as [Point2, Point2],
							moves: a.moves as Point2,
							direction: a.direction as FoldDirection,
							angle: a.angle as number,
							...(through ? { through: through as string[] } : {})
						});
					}
				} else
					errors.push(
						`${at}: do must be fold, crease, flip, place or fold-through, is ${JSON.stringify(a.do)}`
					);
			});
			steps.push({ label: typeof value.label === 'string' ? value.label : undefined, actions });
		});

	if (errors.length) return { ok: false, errors };
	// fold-through actions become plain folds (split faces, new folds), as the viewer builds them
	const compiled = compileFoldThrough({
		format: FORMAT,
		version: CURRENT_VERSION,
		name: data.name as string,
		unit: typeof data.unit === 'string' ? data.unit : undefined,
		points,
		faces,
		folds,
		steps
	});
	if (!compiled.ok) return compiled;
	return { ok: true, from, notes, model: compiled.model };
}

/** Number of steps. */
export function stepCount(model: FoldModel): number {
	return model.steps.length;
}
