// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-07
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// /llms.txt: plain text for a language model given only this link -- the guide to writing an
// origami model, framed by $lib/llmsText. Prerendered: the static build writes it as a file
// (build/llms.txt), read from documentation/origami-model-guide.md at build time, so the
// guide stays the one source.
import { llmsText } from '$lib/llmsText';
import guide from '../../../documentation/origami-model-guide.md?raw';

export const prerender = true;

export function GET() {
	return new Response(llmsText(guide), {
		headers: { 'content-type': 'text/plain; charset=utf-8' }
	});
}
