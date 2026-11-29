// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-11-28
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// Texts of the spaces page's NDC -> screen description (3D -> 3D category, the last matrix of
// the pipeline: the viewport transform -- still 3D, depth is kept), rendered by DescriptionSections.svelte (shape in
// $lib/description). { formula } blocks are computed live by ScreenDescription.svelte from
// the typed screen size (width, height in pixels), the point in NDC and the stage t.
import type { Section } from '$lib/description';

export const SCREEN_SECTIONS: Section[] = [
	{
		title: 'NDC to the screen: pixels',
		blocks: [
			{
				text: 'From NDC to screen space. The step after clip to NDC, the last matrix: everything the camera can see is in the cube from $-1$ to $1$. The screen counts in pixels instead -- from $0$ to its width and height. The viewport transform takes the cube onto the screen.'
			},
			{
				text: 'Still 3D: $x$ and $y$ become the pixel, $z$ becomes the depth $0..1$ -- three numbers in, three numbers out, nothing thrown away. $W$ is a stretch and a shift, it has an inverse.'
			},
			{
				text: 'The point $p$ is typed in NDC here (inside the cube: every coordinate between $-1$ and $1$); it starts about where camera to clip left its point. The grid on the near face is the screen: one cell per pixel.'
			}
		]
	},
	{
		title: 'Step 1: the viewport matrix',
		blocks: [
			{
				text: 'Half the size scales $-1..1$ to a range as wide as the screen, half the size again shifts it to start at $0$; $z$ goes from $-1..1$ to $0..1$ the same way. A stretch and a shift -- no divide, $w$ stays $1$:'
			},
			{ formula: 'general' },
			{ formula: 'values' }
		]
	},
	{
		title: 'Step 2: NDC to the screen',
		blocks: [{ formula: 'apply' }]
	},
	{
		title: 'Step 3: the pixel',
		blocks: [
			{
				text: 'Pixel $(i, j)$ covers $i..i{+}1$ and $j..j{+}1$, its centre is at $(i + 0.5, j + 0.5)$. Rounding down gives the pixel the point falls in, filled in the viewport:'
			},
			{ formula: 'pixel' }
		]
	},
	{
		title: 'Step 4: the depth',
		blocks: [
			{
				text: 'Near lands on depth $0$, far on $1$. Every pixel keeps the depth of what was drawn into it (the depth buffer); something new is drawn there only when its depth is smaller -- nearer:'
			},
			{ formula: 'depth' }
		]
	},
	{
		title: 'Counted from the bottom left',
		blocks: [
			{
				text: 'OpenGL (and three.js) count pixels from the bottom-left corner, $y$ going up, as in NDC -- so the picture keeps its way up. Images and the browser count rows from the top instead; there $y$ is flipped:'
			},
			{ formula: 'flip' }
		]
	},
	{
		title: 'The aspect',
		blocks: [
			{
				text: 'The cube is square, the screen need not be: a screen twice as wide stretches the picture twice as wide. That is what the aspect (width / height) in $P$ is for -- it squeezes $x$ first, so it comes out right here. The camera here has aspect $1$, so a square screen keeps the picture as it is.'
			}
		]
	},
	{
		title: 'Where it becomes 2D',
		blocks: [
			{
				text: 'Not in this step. The picture becomes 2D when the triangles are drawn into the pixels (rasterization) and the depth test keeps, per pixel, only the nearest: then the depth is used up and only the colours are left -- a 2D image. That is a step of its own, after this one.'
			}
		]
	},
	{
		title: 'The stage t',
		blocks: [
			{
				text: 'Drag the bar: the cube stretches and moves onto the screen, $M(t) = I + t\\,(W - I)$ -- the boxes in it and the grid on its near face go along. Past half way the point fills its pixel.'
			},
			{ formula: 'stageValues' },
			{ formula: 'stagePoint' }
		]
	},
	{
		title: 'Self experimentation and comprehension',
		blocks: [
			{
				text: 'put $p$ at $(-1, -1, -1)$: pixel $(0, 0)$, depth $0$ -- the bottom-left corner, near'
			},
			{ text: 'put $p$ at $(0, 0, 0)$: the middle of the screen, depth $0.5$' },
			{ text: 'make the screen wider than high: the boxes stretch (the camera assumed aspect 1)' },
			{ text: 'move $p$ past $1$ in $x$: it lands right of the screen, in no pixel' }
		]
	}
];
