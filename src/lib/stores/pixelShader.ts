// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-12
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The pixel shader page's bench ($lib/pixel/bench): its stages and editable shaders with the
// stores its panel (PixelShaderPanel.svelte) and its scene (ThreePixelShader.svelte) share.
import { createBench } from '$lib/pixel/bench';
import { EDITABLE_SHADERS, STAGES } from '$lib/pixel/stages';

export const PIXEL_BENCH = createBench(STAGES, EDITABLE_SHADERS);
