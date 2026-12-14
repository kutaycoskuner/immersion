<h1 align="center">
    Project Immersion
</h1>
<h3 align="center">
    Study project: web graphics experiments with three.js / vector math / custom shaders
</h3>
<p align="center">
    Live: <a href="https://kutaycoskuner.github.io/immersion/">kutaycoskuner.github.io/immersion</a>
</p>

<p align="center">
    <img alt="SvelteKit 2" src="https://img.shields.io/badge/SvelteKit-2-orange?logo=svelte&logoColor=white" />
    <img alt="Svelte 5" src="https://img.shields.io/badge/Svelte-5-orange?logo=svelte&logoColor=white" />
    <img alt="Three.js" src="https://img.shields.io/badge/Three.js-0.180-black?logo=three.js&logoColor=white" />
    <img alt="Version" src="https://img.shields.io/badge/Version-0.44.0-blue" />
    <img alt="Project Start" src="https://img.shields.io/badge/project_start-05_Jan_2025-green" />
    <img alt="Last Update" src="https://img.shields.io/github/last-commit/kutaycoskuner/immersion/dev" />
</p>

<p align="center">
    <img alt="Pixel scene: a low resolution grass field with quantized colours and screen space outlines, lit by a point light circling above it" src="_display/v0.32-pixel_light.gif" />
    <br>
    <sub><i>v0.32.0 pixel scene: light interaction on the ground and the grass</i></sub>
</p>

<p align="center">
    <img alt="Grass blades drawn as billboarded quads with alpha textures, rendered with a custom instanced shader" src="_display/v0.31.5-billboarding.gif" />
    <br>
    <sub><i>v0.31.5 billboarding and alpha textures on custom shaders</i></sub>
</p>

<p align="center">
    <img alt="Vector page: two vectors on a fading grid changed with the sliders of the control pane, the dot product steps update beside them" src="_display/v0.23-vector_control_on_ui.gif" />
    <br>
    <sub><i>v0.23.0 vector control on the ui</i></sub>
</p>

<p align="center">
    <img alt="Two static vectors with cone tips drawn from the origin on the grid" src="_display/v0.22.0-drawing_vectors-20250318.gif" />
    <br>
    <sub><i>v0.22.0 drawing static vectors</i></sub>
</p>

# Installation and Use

### Prerequisites

- **Node.js 22+**: [Install Node.js](https://nodejs.org/en/download/package-manager)
- **pnpm 9** (the lock file is pnpm's): `npm install -g pnpm`

### Install and run

```bash
# 1. Clone the repository and go into it
git clone https://github.com/kutaycoskuner/immersion.git
cd immersion

# 2. Install packages
pnpm install

# 3. Start the development server: http://localhost:5173/ opens the vector page
pnpm dev

# optional: type check, unit tests
pnpm check
pnpm test:unit --run
```

### Build

```bash
# writes the static site to build/ (relative paths, so it works from any folder)
pnpm build

# serve that build locally
pnpm preview
```

More in [development](documentation/development.md): deployment, version bar, how a scene is built and cleaned up.

# Docs

- [Vectors page](documentation/vectors-page.md): dot and cross product, the Controls pane, what the viewport draws, changing the texts
- [Transformations page](documentation/transformations-page.md): translation, scaling and rotation, the switch, editable matrices, the stage bar, how M(t) works, adding a transformation
- [Viewport gizmo](documentation/viewport-gizmo.md): axis views, drag orbit, keys, orthographic switch, adding it to a scene
- [Spaces page](documentation/spaces-page.md): the steps between coordinate spaces -- 3D → 3D (local → world, the model matrix; world → camera, the view matrix; camera → clip, the matrix P and the clip test; clip → NDC, the divide by w squeezing the frustum into the cube; NDC → screen, the viewport transform to pixels and depth) and 3D → 2D (orthographic and perspective projection, the divide by w); each step names the space it starts and ends in
- [Origami page](documentation/origami-page.md): folding a flat sheet step by step, the model file format (points, faces, folds, steps of fold / crease / flip / place actions) and its versions, drag and drop, adding a model
- [Writing an origami model](documentation/origami-model-guide.md): a guide for LLMs (and people) making new fold models -- the file's fields and rules, solids and paper, fold-through, computing the numbers, checking the result; also served as [llms.txt](https://kutaycoskuner.github.io/immersion/llms.txt), self-contained, to give a language model as one link
- [Wave page](documentation/wave-page.md): z(t) = Re(t) + i Im(t) along a time axis with its three projections (circle, cosine, sine); formulas typed as in the function plotter, parameters as sliders, presets, the base for Euler and Fourier
- [Pixel shader page](documentation/pixel-shader-page.md): the four passes (object normals, object depth, scene colour and depth, outlines and upscale), the stage switch, the live shader editor and how its errors work
- [Pixel world: the techniques in its shaders](documentation/pixel-world-explained.md): instancing, billboarding, deferred shading, color quantization, shadow map, outlines, pixelation ... each with its code, compared with the first pixel study
- [Pixel world page](documentation/pixel-world-page.md): what makes the look (light counted in levels, grass lit at its foot, whole pixels), the four passes, the panels, how to change colours, grass and objects
- [Unfolding cube page](documentation/unfolding-page.md): use, toolbar, how the cube's hinges fold, the base for origami
- [Page layout](documentation/page-layout.md): framed areas, the draggable split, descriptions as data with KaTeX, fit to width, matrices with inputs
- [Development](documentation/development.md): commands, paths and deployment, version and last update, scene lifecycle, shared state

# Pages

The top-left links switch between the pages; the bottom-left bar links to this repository, three.js and other projects and shows the version and last update. Esc opens the settings overlay, where a `.gltf` model can be loaded into the scene. In the 3d scenes: drag to orbit, wheel to zoom, the [viewport gizmo](documentation/viewport-gizmo.md) bottom right; W A S D move the camera on the vectors, display model, motion animation and pixel shader pages.

- **vectors** (`/`): two vectors and a step by step description of their dot or cross product, with the live values ([more](documentation/vectors-page.md))
- **transformations** (`/transformations`): a cube transformed by a matrix you type in, translation, scaling or rotation (Euler angles), with a 0..1 bar for the stage; each has its own link: `/transformations/translation`, `/scaling`, `/rotation` ([more](documentation/transformations-page.md))
- **spaces** (`/spaces`): the steps between coordinate spaces under the categories 3D → 3D (local → world: position, rotation, scale make the model matrix; local and world axes in the viewport; world → camera: a camera typed as eye and target makes the view matrix by lookAt, the world moves until the camera is at the origin; camera → clip: a perspective camera's frustum with fov, near, far, the clip test; clip → NDC: the divide by w squeezes the frustum into the cube, depth kept; NDC → screen: width and height in pixels, the cube stretches onto the pixel grid, the point's pixel and depth) and 3D → 2D (orthographic and perspective projection, a transformation that cannot be undone); each step says from which space to which; same panel and stage bar as the transformations page ([more](documentation/spaces-page.md))
- **unfolding cube** (`/unfolding`): a cube that turns by itself after 4 s without input, stops when you move, unfolds into its flat net on a click; face names and Blender-style colours as toggles; the reference for the coming origami page ([more](documentation/unfolding-page.md))
- **origami** (`/origami`): a flat sheet folded into a finished piece, step by step: play, step buttons and a progress line, every change of step played (no dragging); models are JSON files, bundled ones with their own link (`/origami/dodecahedron`, `/origami/cube`, `/origami/plane`: a paper plane with creases, a flip, wings folded through every layer, and its final pose) or dropped on the page ([more](documentation/origami-page.md))
- **wave** (`/wave`): a point of the complex plane moving with time, drawn along the t axis with its three projections -- the circle (Re, Im) on the front plane, cos on the floor, sin on the back wall; Re(t) and Im(t) typed as formulas (the parser from imge's function plotter), every other name a parameter slider, a time bar with play; presets: the complex exponential e^((a+iω)t) and a three-term Fourier square wave ([more](documentation/wave-page.md))
- **display model** (`/import_gltf`): a lit scene for a model loaded in the settings overlay
- **motion animation** (`/keyframe`): a gltf model playing its keyframe animation
- **pixel shader** (`/pixel`): low resolution render with colour quantization, depth + normal outlines, instanced grass with wind sway and a moving point light. A panel shows each pass on its own (colour, normals, object depth, scene depth, outlines) and edits the fragment shaders live, syntax-highlighted: errors are shown and their line marked, the last working version keeps drawing ([more](documentation/pixel-shader-page.md))
- **pixel world** (`/pixelworld`): a small world as 3D pixel art, inspired by [t3ssel8r](https://www.youtube.com/@t3ssel8r)'s awesome work: a windy field of grass and a stone ruin whose light comes in whole steps -- a sun and moon by the hour, drifting cloud shadows, a lamp that can follow the mouse. Stages and shaders as on the pixel shader page ([more](documentation/pixel-world-page.md))

# Features

- [x] svelte layouts, pages, markdown rendering
- [x] color theme
- [x] base three.js scene with a fading grid and x / z axes (custom glsl shader)
- [x] settings overlay with gltf model import
- [x] vectors with cone tips, coordinate labels and ground plane references
- [x] vector controls on the ui (tweakpane)
- [x] own viewport gizmo (axis views, drag orbit, numpad keys, reset view, orthographic switch on the vectors and transformations pages), replacing the three-viewport-gizmo library
- [x] math rendering with katex (the vector descriptions, markdown)
- [x] dot product steps, angle arc between the vectors, scalar projection vector and line
- [x] cross product steps, cross product vector and its parallelogram
- [x] vector page in resizable framed areas: description (sections, own scroll, thin scrollbar) and viewport; description texts as data with inline $...$ math
- [x] version and last update (build date) in the bottom-left bar; the version comes from package.json
- [x] unfolding cube
- [x] unfolding cube reworked: full-window viewport, idle spin after 4 s (not when unfolded), click to unfold, face names and random colours as toolbar toggles
- [x] origami: fold model JSON format (points, faces, folds: line, fixed / moving, valley / mountain, angle, step), loader with checks, dodecahedron and cube, step bar with play, drag and drop of model files
- [x] origami: format version 2 with an upgrade chain from version 1; steps as actions: fold, crease (the reference line), flip, place (final pose); flat 180-degree folds with layer order; the paper plane up to the wings
- [x] origami: fold-through -- a fold line on the folded stack, the layers it crosses split and hung by the program; the plane's wings
- [ ] origami: flat (180-degree) fold-throughs with the layer order worked out
- [x] keyframe animation test scene
- [x] pixel scene: gpu instancing with a custom shader, billboarded alpha textured grass, wind sway
- [x] pixel scene: point light interaction, ground colour passed to the grass, colour quantization
- [x] pixel scene: depth + normal screen space outlines, pixelization
- [x] pixel world: flat grass reactive to light in steps (sun, moon, lamp, clouds), object shadows and edges, pixel-steady camera
- [x] pixel world: weather (sunny, cloudy, windy, rain, storm, snow)
- [ ] pixel world: trees; water with reflections
- [x] transformations page: translation matrix, before / after stages, cube moved by the matrix
- [x] transformations: draggable 0..1 bar for the stage t, all values follow it
- [x] transformations: scaling, switch between translation / scaling / rotation
- [x] transformations: rotation with Euler angles (x, then y, then z), arc path
- [ ] transformations: quaternion rotation
- [x] spaces page: categories 3D → 3D (local → world) and 3D → 2D (orthographic, perspective with the divide by w)
- [x] spaces: world → camera (view matrix, lookAt)
- [x] spaces: camera → clip (frustum, clip test) and clip → NDC (the divide by w) under 3D → 3D: depth is kept
- [x] spaces: NDC → screen under 3D → 3D (viewport transform, pixel grid, depth 0..1: still 3D); each step names its start and end space
- [ ] spaces: tangent space
- [x] wave: base page -- curve along t, three projections, formulas and parameters, presets
- [ ] wave: Euler step by step; Fourier with arrows tip to tail (epicycles)
- [ ] spaces: rasterization and the depth test
- [x] hand gizmo model: simple low-poly right hand, flat colours with one outline, fingers along the axes in the axis colours
- [x] gizmo: hand button (hand instead of the axes), R / L for right- and left-handed axes
- [ ] steps between the vectors: normalize, then move from vector 1 to vector 2
- [ ] markdown rendering with footnotes and toc
- [ ] json rendering
