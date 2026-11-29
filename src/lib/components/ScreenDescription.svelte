<script lang="ts">
	// -----------------------------------------------------------------------------------------
	//   author          : Kutay Coskuner
	//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
	//   last update     : 2026-11-28
	//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
	//                     Check outputs before relying on them.
	// -----------------------------------------------------------------------------------------
	// Description of the spaces page's NDC -> screen (the viewport transform): the live
	// formulas for the typed screen size (width, height in pixels), the typed NDC point and
	// the stage t -- W in symbols and numbers, the point on the screen, its pixel, its depth,
	// the flip for top-left rows, and the stage; the words around them are SCREEN_SECTIONS in
	// $lib/screenDescriptions, laid out by DescriptionSections.
	import DescriptionSections from '$lib/components/DescriptionSections.svelte';
	import { SCREEN_SECTIONS } from '$lib/screenDescriptions';
	import { apply, pixelOf, viewportMatrix } from '$lib/transformMath';
	import { POINT_COLOR, homogeneous } from '$lib/stores/transform';
	import { colored, num } from '$lib/vectorTex';
	import type { Vec3 } from '$lib/vectorMath';
	import { col, numeric, rows } from '$lib/clipTex';

	let { size, point, t }: { size: Vec3; point: Vec3; t: number } = $props();

	const pNdc = colored(POINT_COLOR, 'p_{ndc}');
	const pScreen = colored(POINT_COLOR, 'p_{screen}');

	const formulas = $derived.by(() => {
		const p4 = homogeneous(point);
		const W = viewportMatrix(size);
		const screen = apply(W, p4);
		const pixel = pixelOf(screen, size);
		const M = viewportMatrix(size, t);
		const [w, h] = [num(size.x), num(size.y)];
		return {
			general: `W = ${rows([
				['\\frac{w}{2}', 0, 0, '\\frac{w}{2}'],
				[0, '\\frac{h}{2}', 0, '\\frac{h}{2}'],
				[0, 0, '\\frac{1}{2}', '\\frac{1}{2}'],
				[0, 0, 0, 1]
			])} \\qquad w = ${w}, \\; h = ${h} \\text{ pixels}`,
			values: `W = ${numeric(W)}`,
			apply: `${pScreen} = W \\, ${pNdc} = ${numeric(W)} ${col(p4.map(num))} = ${colored(POINT_COLOR, col(screen.map(num)))}`,
			pixel: pixel
				? `(i, j) = (\\lfloor ${num(screen[0])} \\rfloor, \\lfloor ${num(screen[1])} \\rfloor) = (${pixel.i}, ${pixel.j}) \\qquad \\text{centre } (${num(pixel.i + 0.5)}, ${num(pixel.j + 0.5)})`
				: `(${num(screen[0])}, ${num(screen[1])}) \\text{ with depth } ${num(screen[2])}: \\text{ outside the screen, no pixel}`,
			depth: `\\text{depth} = \\frac{z + 1}{2} = \\frac{${num(point.z)} + 1}{2} = ${num(screen[2])} \\qquad z = -1 \\to 0 \\; (\\text{near}), \\quad z = 1 \\to 1 \\; (\\text{far})`,
			flip: `y_{\\text{row from the top}} = h - y = \\frac{1 - y_{ndc}}{2} \\, h = ${num(size.y - screen[1])}`,
			stageValues: `M(${num(t)}) = I + ${num(t)}\\,(W - I) = ${numeric(M)}`,
			stagePoint: `${pScreen}(${num(t)}) = ${colored(POINT_COLOR, col(apply(M, p4).map(num)))}`
		};
	});
</script>

<DescriptionSections sections={SCREEN_SECTIONS} {formulas} />
