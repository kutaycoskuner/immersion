// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-11
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// expr.ts -- math expressions, pure: text like "e^(a*t)*cos(omega*t)" becomes a function of one
// variable and named parameters. No eval: a small parser (precedence climbing) builds a tree
// of closures. Taken from imge's function plotter (imge: src/lib/plot/expr.ts, 2026-11-30);
// the one change: the variable's name is an argument (`t` on the wave page, `x` by default),
// so the same parser serves functions of time.
//   - numbers (2, 0.5, .5, 1e-3), the variable, parameters (any other name: a, b, k, omega ...)
//   - + - * / ^ (power, right to left; -t^2 = -(t^2)), parentheses
//   - implicit multiplication: 2t, 3(t+1), t sin(t), (t+1)(t-1); names are whole words, so
//     "at" is one parameter: write a*t
//   - functions: sin cos tan asin acos atan sinh cosh tanh exp ln log (base 10) sqrt abs
//     floor ceil round sign; min max pow with two arguments
//   - constants: pi, e, tau
//   - an optional "y =", "f(t) =" (any name with the variable in parentheses) in front is
//     skipped
// Errors say what went wrong and where (a character position), for the page to show. Used by
// the wave page (src/lib/wave/, documentation/wave-page.md).
// -----------------------------------------------------------------------------------------

/** A compiled expression: evaluate at the variable's value with parameter values; the
 *  parameter names it uses. */
export interface Compiled {
	fn: (x: number, params: Record<string, number>) => number;
	params: string[];
}

/** A parse error: what went wrong, and at which character of the text. */
export interface ExprError {
	message: string;
	at: number;
}

type Node = (x: number, p: Record<string, number>) => number;

// thrown inside the parser and turned into an ExprError by compile(); a class, not an object
// literal: the production minifier dropped the `message` of a thrown `{ message, at }`
class ParseFailure {
	constructor(
		readonly message: string,
		readonly at: number
	) {}
}

/** One-argument functions by name. */
export const FUNCTIONS: Record<string, (v: number) => number> = {
	sin: Math.sin,
	cos: Math.cos,
	tan: Math.tan,
	asin: Math.asin,
	acos: Math.acos,
	atan: Math.atan,
	sinh: Math.sinh,
	cosh: Math.cosh,
	tanh: Math.tanh,
	exp: Math.exp,
	ln: Math.log,
	log: Math.log10,
	sqrt: Math.sqrt,
	abs: Math.abs,
	floor: Math.floor,
	ceil: Math.ceil,
	round: Math.round,
	sign: Math.sign
};

/** Two-argument functions by name. */
export const FUNCTIONS2: Record<string, (a: number, b: number) => number> = {
	min: Math.min,
	max: Math.max,
	pow: Math.pow
};

/** Constants by name. */
export const CONSTANTS: Record<string, number> = { pi: Math.PI, e: Math.E, tau: 2 * Math.PI };

type Token = { kind: 'num' | 'name' | 'op'; text: string; at: number; value?: number };

function tokenize(text: string): Token[] | ExprError {
	const out: Token[] = [];
	const re =
		/\s*(?:(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)|([A-Za-z_][A-Za-z0-9_]*)|([-+*/^(),]))/y;
	let i = 0;
	while (i < text.length) {
		if (/^\s*$/.test(text.slice(i))) break;
		re.lastIndex = i;
		const m = re.exec(text);
		if (!m)
			return {
				message: `unexpected "${text.slice(i).trim()[0]}"`,
				at: i + (text.slice(i).length - text.slice(i).trimStart().length)
			};
		const at = m.index + m[0].length - (m[1] ?? m[2] ?? m[3]).length;
		if (m[1]) out.push({ kind: 'num', text: m[1], at, value: Number(m[1]) });
		else if (m[2]) out.push({ kind: 'name', text: m[2], at });
		else out.push({ kind: 'op', text: m[3], at });
		i = re.lastIndex;
	}
	return out;
}

/**
 * Compiles an expression of one variable and parameters.
 *
 * Args:
 *     source: the text.
 *     variable: the variable's name (default x); every other name is a parameter.
 *
 * Returns:
 *     The function and its parameter names (sorted), or an error with its position.
 */
export function compile(source: string, variable = 'x'): Compiled | ExprError {
	const prefix = source.match(
		new RegExp(`^\\s*(?:y|[A-Za-z_][A-Za-z0-9_]*\\s*\\(\\s*${variable}\\s*\\))\\s*=`)
	);
	const offset = prefix ? prefix[0].length : 0;
	const read = tokenize(source.slice(offset));
	if (!Array.isArray(read)) return { ...read, at: read.at + offset };
	const tokens: Token[] = read; // an array from here on (also inside the closures below)
	if (!tokens.length) return { message: 'empty', at: offset };
	const params = new Set<string>();
	let pos = 0;
	const peek = () => tokens[pos];
	const fail = (message: string, t: Token | undefined = peek()): never => {
		throw new ParseFailure(message, (t ? t.at : source.length - offset) + offset);
	};
	const isOp = (t: Token | undefined, op: string) => t?.kind === 'op' && t.text === op;
	// does a primary start here (for implicit multiplication: 2x, 3(x+1), x sin(x))?
	const startsPrimary = (t: Token | undefined) =>
		!!t && (t.kind === 'num' || t.kind === 'name' || isOp(t, '('));

	function expression(): Node {
		let left = term();
		while (isOp(peek(), '+') || isOp(peek(), '-')) {
			const op = tokens[pos++].text;
			const right = term();
			const l = left;
			left = op === '+' ? (x, p) => l(x, p) + right(x, p) : (x, p) => l(x, p) - right(x, p);
		}
		return left;
	}

	function term(): Node {
		let left = unary();
		for (;;) {
			const t = peek();
			if (isOp(t, '*') || isOp(t, '/')) {
				pos++;
				const right = unary();
				const l = left;
				left = t.text === '*' ? (x, p) => l(x, p) * right(x, p) : (x, p) => l(x, p) / right(x, p);
			} else if (startsPrimary(t)) {
				const right = power();
				const l = left;
				left = (x, p) => l(x, p) * right(x, p);
			} else return left;
		}
	}

	function unary(): Node {
		if (isOp(peek(), '-')) {
			pos++;
			const inner = unary();
			return (x, p) => -inner(x, p);
		}
		if (isOp(peek(), '+')) {
			pos++;
			return unary();
		}
		return power();
	}

	function power(): Node {
		const base = primary();
		if (isOp(peek(), '^')) {
			pos++;
			const exponent = unary(); // right to left: 2^3^2 = 2^(3^2); 2^-1 works
			return (x, p) => Math.pow(base(x, p), exponent(x, p));
		}
		return base;
	}

	function primary(): Node {
		const t = peek();
		if (!t) return fail('the expression ends too early');
		if (t.kind === 'num') {
			pos++;
			const v = t.value!;
			return () => v;
		}
		if (isOp(t, '(')) {
			pos++;
			const inner = expression();
			if (!isOp(peek(), ')')) fail('missing )');
			pos++;
			return inner;
		}
		if (t.kind === 'name') {
			pos++;
			const name = t.text;
			if (name in FUNCTIONS || name in FUNCTIONS2) {
				if (!isOp(peek(), '(')) fail(`${name} needs ( ): ${name}(x)`, t);
				pos++;
				const a = expression();
				if (name in FUNCTIONS2) {
					if (!isOp(peek(), ',')) fail(`${name} takes two values: ${name}(a, b)`);
					pos++;
					const b = expression();
					if (!isOp(peek(), ')')) fail('missing )');
					pos++;
					const f2 = FUNCTIONS2[name];
					return (x, p) => f2(a(x, p), b(x, p));
				}
				if (!isOp(peek(), ')')) fail('missing )');
				pos++;
				const f = FUNCTIONS[name];
				return (x, p) => f(a(x, p));
			}
			if (name === variable) return (x) => x;
			if (name in CONSTANTS) {
				const v = CONSTANTS[name];
				return () => v;
			}
			params.add(name);
			return (_x, p) => p[name] ?? NaN;
		}
		return fail(`unexpected "${t.text}"`);
	}

	try {
		const node = expression();
		if (pos < tokens.length) fail(`unexpected "${peek().text}"`);
		return { fn: node, params: [...params].sort() };
	} catch (e) {
		if (e instanceof ParseFailure) return { message: e.message, at: e.at };
		throw e;
	}
}

/** Whether compile() failed. */
export const isError = (r: Compiled | ExprError): r is ExprError => !('fn' in r);
