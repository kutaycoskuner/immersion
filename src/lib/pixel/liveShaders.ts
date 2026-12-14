// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-12
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// Live editing of a running scene's fragment shaders, for a bench's sources ($lib/pixel/bench):
// a new source is applied at once; one that does not compile is reported in bench.errors (lines
// counted in the source as typed) and its last working source is put back, so the picture never
// breaks. Used by the scenes of the pixel shader and the pixel world page. Contract: make it
// after the renderer, call settle() after every drawn frame, dispose() on unmount. It takes
// over renderer.debug.onShaderError.
import type { WebGLRenderer } from 'three';
import type { ShaderBench } from './bench';

export interface LiveShaders {
	/** After a frame: a pending source drawn twice without an error is the working one. */
	settle: () => void;
	/** Stops following the sources; the materials (they outlive the page) keep what works. */
	dispose: () => void;
}

export function liveShaders(renderer: WebGLRenderer, bench: ShaderBench): LiveShaders {
	// three.js checks a shader when it is first drawn, so a new source is "pending" until
	// it has been drawn twice without an error; an error puts the last working source back
	const working: Record<string, string> = Object.fromEntries(
		bench.shaders.map((s) => [s.id, s.material.fragmentShader])
	);
	const pending = new Map<string, { source: string; frames: number }>();
	const setError = (id: string, error: string | null) =>
		bench.errors.update((e) => ({ ...e, [id]: error }));

	renderer.debug.onShaderError = (gl, program, _vertex, fragment) => {
		const full = gl.getShaderSource(fragment) ?? '';
		// the pending shader whose source this is (three may rewrite a source a little: with
		// a single one pending, it is that one)
		const candidates = bench.shaders.filter((s) => pending.has(s.id));
		const shader =
			candidates.find((s) => full.includes(pending.get(s.id)!.source)) ??
			(candidates.length === 1 ? candidates[0] : undefined);
		const log = (
			gl.getShaderInfoLog(fragment) ||
			gl.getProgramInfoLog(program) ||
			'did not compile'
		).trim();
		if (!shader) return void console.error(log);
		// three puts its own lines before the source: count from the source as typed
		const offset = full.split('\n').length - pending.get(shader.id)!.source.split('\n').length;
		const message = log.replace(
			/(\d+):(\d+):/g,
			(_, file, line) => `line ${Number(line) - offset}:`
		);
		pending.delete(shader.id);
		shader.material.fragmentShader = working[shader.id];
		shader.material.needsUpdate = true;
		setError(shader.id, message);
	};

	function applySources(sources: Record<string, string>) {
		for (const shader of bench.shaders) {
			const source = sources[shader.id];
			if (source === undefined) continue;
			if (source === shader.material.fragmentShader) {
				// back to what is drawn already (a reset after an error): nothing to compile
				if (!pending.has(shader.id)) setError(shader.id, null);
				continue;
			}
			shader.material.fragmentShader = source;
			shader.material.needsUpdate = true;
			pending.set(shader.id, { source, frames: 0 });
		}
	}

	function settle() {
		for (const [id, p] of pending) {
			if (++p.frames < 2) continue;
			working[id] = p.source;
			pending.delete(id);
			setError(id, null);
		}
	}

	const unsubscribe = bench.sources.subscribe(applySources);

	function dispose() {
		unsubscribe();
		for (const shader of bench.shaders)
			if (shader.material.fragmentShader !== working[shader.id]) {
				shader.material.fragmentShader = working[shader.id];
				shader.material.needsUpdate = true;
			}
	}

	return { settle, dispose };
}
