// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// What a shader page's panel and its scene share ("bench"): the stages the final pass can show,
// the fragment shaders that can be edited, and the stores between them -- the stage shown, each
// shader's source as typed, the compile error of each (null: it compiled). The panel
// (PixelShaderPanel.svelte) writes the stage and the sources; the scene applies them through
// liveShaders.ts, which writes the errors. One bench per page (stores/pixelShader.ts,
// stores/pixelWorld.ts); module state, so edits survive leaving the page.
import { writable, type Writable } from 'svelte/store';
import type { ShaderMaterial } from 'three';

export interface Stage {
	/** The value of the final pass's uStage uniform. */
	id: number;
	label: string;
	/** Which pass it comes from and what it shows. */
	note: string;
}

export interface EditableShader {
	id: string;
	label: string;
	/** The techniques in it. */
	note: string;
	/** Its fragment shader is edited; the material keeps its uniforms. */
	material: ShaderMaterial;
}

export interface ShaderBench {
	stages: Stage[];
	shaders: EditableShader[];
	/** Each shader's fragment source as it ships: what "reset" goes back to. */
	originals: Record<string, string>;
	stage: Writable<number>;
	sources: Writable<Record<string, string>>;
	/** What the compiler said, line numbers counted in the source as typed. */
	errors: Writable<Record<string, string | null>>;
}

export function createBench(stages: Stage[], shaders: EditableShader[]): ShaderBench {
	const originals = Object.fromEntries(shaders.map((s) => [s.id, s.material.fragmentShader]));
	return {
		stages,
		shaders,
		originals,
		stage: writable(0),
		sources: writable({ ...originals }),
		errors: writable({})
	};
}
