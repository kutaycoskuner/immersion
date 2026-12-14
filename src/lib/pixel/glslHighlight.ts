// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-12
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// GLSL syntax highlighting, pure: source text in, HTML out, one <span class="tok-..."> per
// coloured token, everything else escaped as it is -- the text keeps every character, so the
// HTML lines up with the editor it is drawn behind (PixelShaderPanel.svelte). A small
// tokenizer, no parser: comments, preprocessor lines, numbers, keywords, types, qualifiers,
// built-in functions and variables, and the page's naming (uName: uniforms, vName: varyings).
// An unfinished /* comment colours to the end, as a compiler would read it.

export type TokenKind =
	| 'comment'
	| 'preprocessor'
	| 'number'
	| 'keyword'
	| 'type'
	| 'qualifier'
	| 'builtin'
	| 'uniform'
	| 'varying';

const KEYWORDS = new Set(
	'if else for while do return break continue discard switch case default struct true false'.split(
		' '
	)
);
const TYPES = new Set(
	(
		'void bool int uint float double vec2 vec3 vec4 bvec2 bvec3 bvec4 ivec2 ivec3 ivec4 uvec2 uvec3 ' +
		'uvec4 mat2 mat3 mat4 mat2x2 mat3x3 mat4x4 sampler2D sampler3D samplerCube sampler2DShadow'
	).split(' ')
);
const QUALIFIERS = new Set(
	'uniform varying attribute in out inout const precision highp mediump lowp flat smooth layout'.split(
		' '
	)
);
const BUILTINS = new Set(
	(
		'radians degrees sin cos tan asin acos atan sinh cosh tanh pow exp log exp2 log2 sqrt inversesqrt ' +
		'abs sign floor ceil fract mod min max clamp mix step smoothstep length distance dot cross ' +
		'normalize faceforward reflect refract matrixCompMult transpose inverse lessThan lessThanEqual ' +
		'greaterThan greaterThanEqual equal notEqual any all not texture texture2D textureCube ' +
		'texture2DLod texelFetch textureSize dFdx dFdy fwidth gl_FragColor gl_FragCoord gl_Position gl_PointSize ' +
		'gl_FrontFacing gl_PointCoord'
	).split(' ')
);

// one alternative per token kind, tried in this order at every position
const TOKEN = new RegExp(
	[
		// 1 comment; an unfinished /* runs to the end of the text ((?![\s\S]): not $, which the
		// m flag makes the end of a line)
		'(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?(?:\\*\\/|(?![\\s\\S])))',
		'(^[ \\t]*#[^\\n]*)', // 2 preprocessor line
		'(\\b\\d+\\.?\\d*(?:[eE][+-]?\\d+)?[uUfF]?\\b|\\.\\d+(?:[eE][+-]?\\d+)?[fF]?\\b)', // 3 number
		'([A-Za-z_]\\w*)' // 4 word
	].join('|'),
	'gm'
);

const escape = (text: string) =>
	text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** What a word is, or null for a plain name. */
export function wordKind(word: string): TokenKind | null {
	if (KEYWORDS.has(word)) return 'keyword';
	if (TYPES.has(word)) return 'type';
	if (QUALIFIERS.has(word)) return 'qualifier';
	if (BUILTINS.has(word)) return 'builtin';
	if (/^u[A-Z]/.test(word)) return 'uniform';
	if (/^v[A-Z]/.test(word)) return 'varying';
	return null;
}

/** The source as HTML with its tokens in spans; every other character kept (escaped). */
export function highlightGlsl(source: string): string {
	let out = '';
	let last = 0;
	for (const m of source.matchAll(TOKEN)) {
		const kind: TokenKind | null = m[1]
			? 'comment'
			: m[2]
				? 'preprocessor'
				: m[3]
					? 'number'
					: wordKind(m[4]);
		out += escape(source.slice(last, m.index));
		out += kind ? `<span class="tok-${kind}">${escape(m[0])}</span>` : escape(m[0]);
		last = m.index + m[0].length;
	}
	return out + escape(source.slice(last));
}

/** The line a compiler message points at ("line 12: ..."), or null. */
export function errorLine(message: string | null): number | null {
	const m = message?.match(/line (\d+):/);
	return m ? Number(m[1]) : null;
}
