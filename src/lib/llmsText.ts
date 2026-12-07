// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-07
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The site's llms.txt (served at /llms.txt by src/routes/llms.txt/+server.ts): a page a
// language model can be given as a single link and understand without any other context --
// what the site is, where things are, and the whole guide to writing an origami model
// (documentation/origami-model-guide.md, the one source; this only frames it). Links in the
// guide are relative to the repository; here they become absolute (the repository on GitHub,
// the example models on the live site), because whoever reads this file has nothing else.
// The guide's headings move one level down, so the file has one title (llms.txt convention:
// one # title, a > summary, then sections).

export const SITE = 'https://kutaycoskuner.github.io/immersion';
export const REPO = 'https://github.com/kutaycoskuner/immersion';
const REPO_FILE = `${REPO}/blob/main`;
// where a relative link in the guide (written from documentation/) points to
const GUIDE_DIR = 'documentation';

/** The frame around the guide: what the site is, the examples, how to try a model. */
const HEADER = `# immersion: writing origami fold models

> immersion is a study site of interactive 3D graphics pages (SvelteKit and three.js). Its origami page folds a flat sheet into a finished piece, step by step, from a JSON model file. This file is everything a language model needs to write such a model file: the format, its rules, how to design solids and paper folds, and how to check the result. It is self-contained; the links are only for looking further.

## Links

- Origami page (drop a model file on it to check and fold it): ${SITE}/origami
- Example models (format version 2, the current one):
    - ${SITE}/origami/cube.json -- a cube: 6 squares, hinge folds
    - ${SITE}/origami/dodecahedron.json -- a dodecahedron: 12 pentagons, hinge folds
    - ${SITE}/origami/plane.json -- a paper plane: flat folds, a crease, a flip, a pose, fold-through wings
- Source of this guide: ${REPO_FILE}/documentation/origami-model-guide.md
- The page and its viewer: ${REPO_FILE}/documentation/origami-page.md
- The loader that checks a file (the rules, in code): ${REPO_FILE}/src/lib/origami/foldFormat.ts

## How to use this

1. Read the guide below whole.
2. Write the model as one JSON file (format "immersion-fold", version 2). Compute the coordinates with a small script; round to 6 decimals.
3. To check it: open ${SITE}/origami and drop the .json file on the page; every problem is listed. Step through it and look from several sides.

---
`;

/**
 * llms.txt from the guide's markdown: the header, then the guide with its headings one level
 * down and its relative links made absolute.
 */
export function llmsText(guide: string): string {
	const body = guide
		// headings one level down: the file keeps one # title
		.replace(/^(#{1,5}) /gm, '#$1 ')
		// relative links (other docs, source files) -> the repository on GitHub
		.replace(/\]\((?!https?:|#|mailto:)([^)]+)\)/g, (_, path: string) => {
			const parts = `${GUIDE_DIR}/${path}`.split('/');
			const resolved: string[] = [];
			for (const part of parts)
				if (part === '..') resolved.pop();
				else if (part !== '.') resolved.push(part);
			return `](${REPO_FILE}/${resolved.join('/')})`;
		});
	return `${HEADER}\n${body.trim()}\n`;
}
