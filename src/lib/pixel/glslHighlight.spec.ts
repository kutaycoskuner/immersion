// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-12
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// Tests for the GLSL highlighter: the HTML keeps every character of the source (it is drawn
// behind the editor and must line up), tokens get their kinds, comments and preprocessor
// lines win over the words in them, the page's shaders highlight without losing a character.
// Run: pnpm test:unit --run
import { describe, expect, it } from 'vitest';
import { errorLine, highlightGlsl, wordKind } from './glslHighlight';
import { PIXEL_BENCH } from '$lib/stores/pixelShader';
import { WORLD_BENCH } from '$lib/stores/pixelWorld';

/** The text of the HTML again: tags dropped, entities back. */
const text = (html: string) =>
	html
		.replace(/<[^>]+>/g, '')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&amp;/g, '&');

describe('highlightGlsl', () => {
	it('keeps every character, so it lines up with the editor', () => {
		for (const bench of [PIXEL_BENCH, WORLD_BENCH])
			for (const source of Object.values(bench.originals))
				expect(text(highlightGlsl(source))).toBe(source);
		const tricky = 'a < b && c > d; /* open\n<tag> */ x\t// end & <\n#define N 2\n';
		expect(text(highlightGlsl(tricky))).toBe(tricky);
	});

	it('colours the kinds of tokens', () => {
		const html = highlightGlsl(
			'uniform vec3 uColor; varying vec2 vUv;\nfloat x = mix(1.0, .5, 2e-3); if (x > 0) return;'
		);
		expect(html).toContain('<span class="tok-qualifier">uniform</span>');
		expect(html).toContain('<span class="tok-type">vec3</span>');
		expect(html).toContain('<span class="tok-uniform">uColor</span>');
		expect(html).toContain('<span class="tok-varying">vUv</span>');
		expect(html).toContain('<span class="tok-builtin">mix</span>');
		expect(html).toContain('<span class="tok-number">1.0</span>');
		expect(html).toContain('<span class="tok-number">.5</span>');
		expect(html).toContain('<span class="tok-number">2e-3</span>');
		expect(html).toContain('<span class="tok-keyword">if</span>');
		expect(html).toContain('x &gt; ');
	});

	it('comments and preprocessor lines win over the words in them', () => {
		const html = highlightGlsl('// uniform vec3\n#define USE_MAP 1\nint a; /* if\nelse */');
		expect(html).toContain('<span class="tok-comment">// uniform vec3</span>');
		expect(html).toContain('<span class="tok-preprocessor">#define USE_MAP 1</span>');
		expect(html).toContain('<span class="tok-comment">/* if\nelse */</span>');
	});

	it('an unfinished block comment runs to the end', () => {
		expect(highlightGlsl('int a; /* open')).toContain('<span class="tok-comment">/* open</span>');
	});

	it('leaves plain names and numbers inside names alone', () => {
		expect(wordKind('color')).toBeNull();
		expect(highlightGlsl('vec2 uv2;')).toContain(' uv2;');
	});
});

describe('errorLine', () => {
	it('reads the line a message points at', () => {
		expect(errorLine("ERROR: line 119: 'depthEdge' : syntax error")).toBe(119);
		expect(errorLine(null)).toBeNull();
		expect(errorLine('did not compile')).toBeNull();
	});
});
