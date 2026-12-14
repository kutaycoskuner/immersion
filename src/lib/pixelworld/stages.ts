// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The pixel world page's stages and editable shaders, as data. A frame (PixelWorldScene.svelte):
//   1 sun       what the sun sees: the objects' depth, for their shadows
//   2 surfaces  ground, grass and objects, no light yet: ramp and shade, normal, position
//   3 light     a colour for each pixel: its light counted in levels, its ramp at that level
//   4 final     the objects' edges, and up to the screen
// All light is in pass 3's one shader, so a new surface (water, a tree) is lit by writing the
// same three textures. The numbers are final-frag.glsl's uStage.
import type { EditableShader, Stage } from '$lib/pixel/bench';
import {
	finalMaterial,
	grassMaterial,
	groundMaterial,
	lightMaterial,
	objectMaterial,
	rainMaterial,
	snowMaterial
} from '$lib/materials/pixelworld.mat';

export const WORLD_STAGES: Stage[] = [
	{
		id: 0,
		label: 'final',
		note: 'pass 4, outlines and pixelation: depth and normal edges, scaled up'
	},
	{ id: 1, label: 'lit', note: 'pass 3, color quantization: the ramp’s colour at the light level' },
	{
		id: 2,
		label: 'levels',
		note: 'pass 3, color quantization: the level alone, dark 0 to white 5'
	},
	{ id: 3, label: 'ramps', note: 'pass 2, surface data: which ramp a pixel takes, and its shade' },
	{
		id: 4,
		label: 'normals',
		note: 'pass 2, surface data: the normals, for light and inner edges; grass has the ground’s'
	},
	{
		id: 5,
		label: 'position',
		note: 'pass 2, color pass from ground to grass: where it is lit; a tuft at its foot'
	},
	{ id: 6, label: 'sun', note: 'pass 1, object shadows: the shadow map, depth from the sun' }
];

export const WORLD_SHADERS: EditableShader[] = [
	{
		id: 'light',
		label: 'light',
		note: 'deferred shading: color quantization with ramps, flat patches, object and cloud shadows, point light',
		material: lightMaterial
	},
	{
		id: 'grass',
		label: 'grass',
		note: 'alpha cutout, wind sway in whole pixels, color pass from ground to grass',
		material: grassMaterial
	},
	{
		id: 'ground',
		label: 'ground',
		note: 'surface data only: ramp, normal, position',
		material: groundMaterial
	},
	{
		id: 'objects',
		label: 'objects',
		note: 'surface data, worn pixels from a hash',
		material: objectMaterial
	},
	{
		id: 'rain',
		label: 'rain',
		note: 'stateless particles: a one pixel line, then a splash',
		material: rainMaterial
	},
	{
		id: 'snow',
		label: 'snow',
		note: 'stateless particles: flakes; the snow that lies is in light',
		material: snowMaterial
	},
	{
		id: 'final',
		label: 'final pass',
		note: 'outlines from depth and normal edges, pixelation, stages',
		material: finalMaterial
	}
];
