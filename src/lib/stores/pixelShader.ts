// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-11
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// State of the pixel shader page's panel: the stage shown, each editable shader's source as
// typed, and the compile error of each (null: it compiled). The panel (PixelShaderPanel.svelte)
// writes the stage and the sources; the scene (ThreePixelShader.svelte) applies them,
// compiles, and writes the errors back. Kept in stores, so edits survive leaving the page.
import { writable } from 'svelte/store';
import { ORIGINAL_SOURCES } from '$lib/pixel/stages';

export const PIXEL_STAGE = writable<number>(0);

export const SHADER_SOURCES = writable<Record<string, string>>({ ...ORIGINAL_SOURCES });

/** What the compiler said, per shader, with line numbers counted in the source as typed. */
export const SHADER_ERRORS = writable<Record<string, string | null>>({});
