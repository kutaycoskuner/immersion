// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-07
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// Tests for the site's llms.txt (llmsText.ts) built from the real guide: one title, the whole
// guide inside, and no relative link left -- whoever reads it has only this file.
// Run: pnpm test:unit --run
import { describe, expect, it } from 'vitest';
import guide from '../../documentation/origami-model-guide.md?raw';
import { REPO, SITE, llmsText } from './llmsText';

describe('llms.txt', () => {
	const text = llmsText(guide);

	it('has one title and the summary first', () => {
		expect(text.startsWith('# ')).toBe(true);
		expect(text.match(/^# /gm)).toHaveLength(1);
		expect(text.split('\n')[2].startsWith('> ')).toBe(true);
	});

	it('holds the whole guide, its headings one level down', () => {
		expect(text).toContain('## Writing an origami model (guide for LLMs)');
		expect(text).toContain('### 4. The file, field by field');
		expect(text).toContain('"format": "immersion-fold"');
		expect(text).toContain('- [ ] `format` is `"immersion-fold"`');
	});

	it('leaves no relative link: every link is absolute', () => {
		const links = [...text.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
		expect(links.length).toBeGreaterThan(0);
		for (const link of links) expect(link).toMatch(/^https:\/\//);
		expect(text).toContain(`${REPO}/blob/main/documentation/origami-page.md`);
		expect(text).toContain(`${SITE}/origami/plane.json`);
	});
});
