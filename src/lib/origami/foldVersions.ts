// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-01
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The version chain of the fold model format ("immersion-fold"): one pure upgrade step per
// version, in order, and the migrator that runs a file of any older version up to the
// current one before it is checked (parseFoldModel in foldFormat.ts checks only the current
// version). Every step returns notes, one per change, so the page can say what it did to an
// old file. A released step is never edited; a further change is a new version and a new
// step here. Samples of every released version stay in the tests (foldModel.spec.ts,
// fixtures/), so old files keep loading.
//   1 -> 2: each fold's `step` number becomes a step's `fold` action -- steps are lists of
//           actions (fold, crease, flip, place), labels move onto their step

export const FORMAT = 'immersion-fold';
export const CURRENT_VERSION = 2;

type Data = Record<string, unknown>;
type Upgrade = (data: Data) => { data: Data; notes: string[] };

const isObject = (v: unknown): v is Data =>
	typeof v === 'object' && v !== null && !Array.isArray(v);

/** 1 -> 2: folds lose their `step`; steps become `{ label, actions: [{ do: 'fold', folds }] }`. */
function upgrade2(data: Data): { data: Data; notes: string[] } {
	// already in the new shape (e.g. a file whose version was lost): nothing to do
	if (Array.isArray(data.steps) && data.steps.some((s) => isObject(s) && 'actions' in s))
		return { data: { ...data, version: 2 }, notes: [] };
	const folds = Array.isArray(data.folds) ? data.folds : [];
	const stepOf = (f: unknown) => (isObject(f) && Number.isInteger(f.step) ? (f.step as number) : 1);
	const count = Math.max(1, ...folds.map(stepOf));
	const labels = new Map<number, string>();
	if (Array.isArray(data.steps))
		for (const s of data.steps)
			if (isObject(s) && Number.isInteger(s.step) && typeof s.label === 'string')
				labels.set(s.step as number, s.label);
	const steps = Array.from({ length: count }, (_, i) => {
		const ids = folds
			.filter((f) => stepOf(f) === i + 1)
			.map((f, k) => (isObject(f) && typeof f.id === 'string' ? f.id : `fold-${k + 1}`));
		const label = labels.get(i + 1);
		return { ...(label ? { label } : {}), actions: [{ do: 'fold', folds: ids }] };
	});
	const geometry = folds.map((f) => {
		if (!isObject(f)) return f;
		const { step: _, ...rest } = f;
		return rest;
	});
	return {
		data: { ...data, version: 2, folds: geometry, steps },
		notes: [`v2: ${folds.length} folds grouped into ${count} steps of fold actions`]
	};
}

/** UPGRADES[n] takes a version n + 1 file to version n + 2 (index 0: 1 -> 2). */
const UPGRADES: Upgrade[] = [upgrade2];

export type UpgradeResult =
	| { ok: true; data: Data; from: number; notes: string[] }
	| { ok: false; errors: string[] };

/**
 * Brings a parsed file of any released version up to CURRENT_VERSION, step by step. Works
 * on a copy; a file without a version is version 1 (the format before versioning).
 */
export function upgradeFoldData(input: unknown): UpgradeResult {
	if (!isObject(input)) return { ok: false, errors: ['not a JSON object'] };
	const from = input.version === undefined ? 1 : input.version;
	if (!Number.isInteger(from) || (from as number) < 1 || (from as number) > CURRENT_VERSION)
		return {
			ok: false,
			errors: [
				`version ${JSON.stringify(input.version)} is not supported (1 to ${CURRENT_VERSION})`
			]
		};
	let data: Data = structuredClone(input);
	const notes: string[] = [];
	for (let v = from as number; v < CURRENT_VERSION; v++) {
		const step = UPGRADES[v - 1](data);
		data = step.data;
		notes.push(...step.notes);
	}
	return { ok: true, data, from: from as number, notes };
}
