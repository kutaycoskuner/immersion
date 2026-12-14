# Pixel shader page

The pixel shader page (`/pixel`): a small scene -- grass, a lit ground, two objects -- drawn at half resolution with outlines, in several passes. A panel on the left shows each pass on its own and lets you edit the shaders while it runs.

## The passes

Every frame is drawn in four passes (`src/lib/components/ThreePixelShader.svelte`), the first three into textures at pixel resolution (half the screen's):

1. **object normals**: only the objects (layer 1), with a material that writes their normals as colours
2. **object depth**: the objects again, for their depth
3. **scene colour and depth**: the whole scene with its own materials (ground, grass, objects)
4. **final pass** (`src/lib/shaders/pp-frag.glsl`): reads the three, finds the outlines -- where the depth jumps (the silhouettes) or the objects' normals turn (their inner edges) -- draws them over the colour and scales the picture up to the screen, pixel for pixel

## The panel

- **stage**: what the final pass shows -- `final` (the finished picture), `colour` (pass 3), `normals` (pass 1), `object depth` (pass 2), `scene depth` (pass 3), `outlines` (only the outlines, over the page background). The line under the buttons names the pass. It is the final shader's `uStage` uniform, so it works as long as the edited final shader keeps those branches
- **shader**: which fragment shader to edit -- `final pass` (pp-frag), `objects` (pixel-frag), `ground` (ground-frag), `grass` (instanced-frag); a `*` marks one that differs from the original; the line below names the techniques in it
- **editor**: its GLSL source, **syntax-highlighted** -- keywords, types, qualifiers (`uniform`, `varying` ...), built-in functions and variables (`mix`, `texture2D`, `gl_FragColor` ...), numbers, comments, `#` lines, and this project's naming: `uName` uniforms, `vName` varyings. A pause in typing (0.4 s) applies it to the running scene; Tab inserts a tab
    - a shader that does not compile: the compiler's message shows under the editor, with line numbers counted in the text you see, and that line is marked red in the editor (the compiler names the line where it noticed the problem: a missing `;` shows on the next statement); the **last working version keeps drawing**, so the picture never breaks
    - **reset** puts the original source back
    - edits are kept while you visit other pages; a reload starts from the originals
- **◂ shader** (top left) hides the panel, **shader ▸** brings it back (kept in this browser)
- typing in the editor does not move the camera (W A S D, the gizmo's keys)

The vertex shaders and the uniforms are not editable here; a fragment shader can use every uniform its material already has.

## How the highlighting works

The editor is a plain textarea with transparent text over a coloured copy of the same text (`$lib/pixel/glslHighlight`: a small tokenizer, source in, HTML out, every character kept), moved with the textarea's scrolling. Both share the font, size, line height, padding and tab width, so each character sits on its copy; the caret and the selection are the textarea's own. No editor library.

## How the live edit works

- three.js checks a shader when it is first drawn, not when it is set: a new source is "pending" until it has been drawn twice without an error, and then becomes the working one
- the error comes through `renderer.debug.onShaderError`: the message is the compiler's log, its line numbers moved back by the lines three.js puts before the source; the material gets its working source back
- leaving the page puts every material back to its working source (the materials outlive the page)

## Background

The scene background is the page background (`--bg`), as on every page. The passes draw into linear textures and the final pass writes them to the screen unconverted, so the scene's own background colour would come out black: the final pass paints the page colour itself (`uBackground`) wherever nothing was drawn.

## Files

| File | What it does |
| --- | --- |
| `src/routes/(app)/pixel/+page.svelte` | the page: the picture, the panel framed on the left, the toggle |
| `src/lib/components/ThreePixelShader.svelte` | the scene and its four passes; applies the stage |
| `src/lib/components/ShaderDock.svelte` | the panel framed at the left with its toggle; shared with the [pixel world page](pixel-world-page.md) |
| `src/lib/components/PixelShaderPanel.svelte` | the panel: stages, shader choice, editor, error, reset; shared too |
| `src/lib/pixel/bench.ts` | what a page gives the panel: its stages, editable shaders, original sources and the stores between panel and scene |
| `src/lib/pixel/liveShaders.ts` | the live edit: applies the sources, reports errors, puts the working source back |
| `src/lib/pixel/stages.ts` | the stages and the editable shaders, as data |
| `src/lib/pixel/glslHighlight.ts` | GLSL syntax highlighting (tokens to coloured spans), the error's line from the compiler's message |
| `src/lib/stores/pixelShader.ts` | `PIXEL_BENCH`, this page's bench |
| `src/lib/shaders/pp-frag.glsl`, `src/lib/materials/pp.mat.ts` | the final pass: outlines, stages (`uStage`), background (`uBackground`) |
| `src/lib/shaders/pixel-frag.glsl`, `ground-frag.glsl`, `instanced-frag.glsl` | the objects', the ground's and the grass's colour |

Tests: `src/lib/pixel/glslHighlight.spec.ts` (the coloured copy keeps every character of the page's shaders and of tricky text, so it lines up; token kinds; comments and `#` lines win over the words in them; an unfinished `/*` runs to the end; the error's line read from a message).

## Next

- the vertex shaders and the uniforms in the panel (outline thickness and strength as sliders)
- the depth stages over the scene's own depth range (with the far plane at 100 they look almost white)
