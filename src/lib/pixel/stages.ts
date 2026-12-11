// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-11
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The pixel shader page's stages and editable shaders, as data. The page renders in passes
// (ThreePixelShader.svelte): 1 the objects' normals, 2 the objects' depth, 3 the scene's
// colour and depth -- all at pixel resolution -- then 4 the final pass (pp-frag.glsl) draws
// the outlines from them and scales up to the screen. A stage is what the final pass shows:
// its `uStage` uniform picks one of the textures it reads, or the outline alone, instead of
// the finished picture. The editable shaders are the fragment shaders the panel can change
// live (PixelShaderPanel.svelte).
import type { ShaderMaterial } from 'three';
import { PostProcessMaterial } from '$lib/materials/pp.mat';
import { PixelMaterial } from '$lib/materials/pixel.mat';
import { groundMaterial } from '$lib/materials/ground.mat';
import { instancedMaterial } from '$lib/materials/instanceQuad.mat';

export interface Stage {
	/** The value of the final pass's uStage uniform. */
	id: number;
	label: string;
	/** Which pass it comes from and what it shows. */
	note: string;
}

export const STAGES: Stage[] = [
	{
		id: 0,
		label: 'final',
		note: 'pass 4: the scene colour with the outlines, scaled up to the screen'
	},
	{
		id: 1,
		label: 'colour',
		note: 'pass 3: the scene colour at pixel resolution, before the outlines'
	},
	{ id: 2, label: 'normals', note: 'pass 1: the objects’ normals (direction as colour)' },
	{ id: 3, label: 'object depth', note: 'pass 2: the objects’ depth, near white, far black' },
	{ id: 4, label: 'scene depth', note: 'pass 3: the whole scene’s depth, near white, far black' },
	{ id: 5, label: 'outlines', note: 'pass 4: only the outlines, found from the depths and normals' }
];

export interface EditableShader {
	id: string;
	label: string;
	/** Its fragment shader is edited; the material keeps its uniforms. */
	material: ShaderMaterial;
}

export const EDITABLE_SHADERS: EditableShader[] = [
	{ id: 'post', label: 'final pass', material: PostProcessMaterial },
	{ id: 'objects', label: 'objects', material: PixelMaterial },
	{ id: 'ground', label: 'ground', material: groundMaterial },
	{ id: 'grass', label: 'grass', material: instancedMaterial }
];

/** Each shader's fragment source as it ships: what "reset" goes back to. */
export const ORIGINAL_SOURCES: Record<string, string> = Object.fromEntries(
	EDITABLE_SHADERS.map((s) => [s.id, s.material.fragmentShader])
);
