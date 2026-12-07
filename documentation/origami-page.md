# Origami page

The origami page (`/origami/<model>`): a flat sheet folded into a finished piece, step by step. The models are JSON files; the bundled ones have their own links, and any model file can be dropped on the page.

| Link | Model |
| --- | --- |
| [/origami/cube](https://kutaycoskuner.github.io/immersion/origami/cube) | 6 squares, 5 folds, 2 steps (also plain `/origami`) |
| [/origami/dodecahedron](https://kutaycoskuner.github.io/immersion/origami/dodecahedron) | 12 pentagons, 11 folds, 3 steps |
| [/origami/plane](https://kutaycoskuner.github.io/immersion/origami/plane) | paper plane (dart), 7 steps: crease the centre, corners in, edges in, turn over, fold in half, stand it on its keel, wings out (fold-through: 8 faces become 16) |

## Use

- **step bar** (bottom centre), one step at a time:
    - **▶ step** plays the next step and stops there (at the end it starts over from the flat sheet); pressed while moving it pauses
    - **0 1 2 3** go to a step: 0 is the flat sheet, the last the finished piece (their tooltips name the step)
    - the **progress line** has a tick at every step and shows where the fold is; a click goes to the nearest step
    - every change of step is **played**, never set by hand: forwards or back, through the steps in between in their order (a step 1.5 s, a jump over several at most 3 s); a new goal while moving turns it around from there. There is no dragging: dragging left the fold between steps and made it stutter
    - the text above the bar shows the current step and its label (above, so its changing length never resizes the line)
- **models** (top left): the bundled models as links
- **drop a model file** (`.json`) anywhere on the page: it is checked and shown instead; a broken file lists every problem it has
- **toolbar** (bottom left): face names (on for solids; off to start with for paper -- a model with flat folds -- whose cut, stacked pieces only overlap), Blender-style random colours; the back of the sheet (the outside of a folded solid) is a darker shade of its face's colour, so a wall seen from outside reads as a wall
- camera: drag to orbit, wheel to zoom, right drag to pan, the [viewport gizmo](viewport-gizmo.md); the camera frames each model flat and folded, which is also the reset view

## The model file

`"format": "immersion-fold"`, `"version": 2`, JSON. Examples: `static/origami/cube.json`, `dodecahedron.json`, `plane.json` (served next to the pages, e.g. `/origami/cube.json`).

```json
{
	"format": "immersion-fold",
	"version": 2,
	"name": "cube",
	"unit": "edge length 1",
	"points": { "p0": [0, 0], "p1": [1, 0], "p2": [1, 1], "p3": [0, 1], "p4": [0, -1], "p5": [1, -1] },
	"faces": {
		"bottom": { "points": ["p0", "p1", "p2", "p3"], "base": true },
		"front": { "points": ["p4", "p5", "p1", "p0"] }
	},
	"folds": [
		{ "id": "fold-front", "line": ["p0", "p1"], "fixed": "bottom", "moving": "front", "direction": "valley", "angle": 90, "type": "hinge" }
	],
	"steps": [
		{ "label": "raise the sides", "actions": [{ "do": "fold", "folds": ["fold-front"] }] }
	]
}
```

- **`points`**: the flat sheet, named 2D points `[x, y]`
- **`faces`**: polygons, their corners **counter-clockwise** seen from the front of the sheet (that defines the front); exactly one face is the `base`, which stays on the ground
- **`folds`**: what the sheet can do, one per face that turns (when it turns is in `steps`)
    - `line`: two points, an edge shared by `fixed` and `moving`; it is the fold axis
    - `fixed`: the face that stays; `moving`: the face that turns, with everything folded onto it
    - `direction`: `valley` turns the moving face up, towards the front of the sheet; `mountain` away from it
    - `angle`: how far it turns, in degrees: 0 flat, 180 folded flat onto `fixed`; the angle between the faces afterwards is 180 minus this (cube 90; dodecahedron 63.43, its faces then meet at 116.57)
    - `type`: `hinge` (rigid faces on a shared edge, for solids); `flat` (paper: a 180-degree fold, `angle` must be 180, that lays the face onto its fixed face, lifted off it to the side it folds to, so stacked layers keep their order and do not flicker)
    - `layers` (flat folds, default 1): how many layer gaps (`LAYER_GAP` 0.004) the face lands off its fixed face -- more when it must clear layers already lying there (the plane's side folds land over the tip and the flap: 2), 0 for a part that only turns back level with its neighbour (the plane's tips)
    - a crease through several layers is written as one flat fold per layer, on that layer's own segment of the crease -- worked out on the flat sheet (mirrored in every crease folded before); a part of a layer that must stay where it is gets a fold of its own that turns it back
- **`steps`**: what a person does, in order; each step a `label` and its `actions`, done together
    - `{ "do": "fold", "folds": [...] }`: these folds close; every fold is folded by one action at most (a fold in no fold action stays open)
    - `{ "do": "crease", "folds": [...] }`: these folds close and open again; the crease line stays drawn -- the reference a person makes before folding to it (the computer knows where to bend, a person needs the line first)
    - `{ "do": "flip", "axis": "y" }`: the whole piece turns over, 180 degrees about the sheet's centre line along `x` (left to right) or `y` (bottom to top)
    - `{ "do": "place", "turn": { "x": 0, "y": -90, "z": 0 }, "lift": 0 }`: the finished piece's pose: turned about the sheet's axes in degrees (x left to right, y bottom to top, z out of the front; applied x, then y, then z), lifted in units. The three turns only say where it ends: on the way it turns along the shortest path (a quaternion slerp), so no turn can swallow another (no gimbal lock); the folds and flips are single turns about one line anyway
    - `{ "do": "fold-through", "id": "wing-left", "line": [[0, 2.414], [-0.48, 0]], "moves": [-0.9, 0.05], "direction": "valley", "angle": 90, "through": ["body-left", "side-left", "flap-left", "tip-left"] }`: a fold the way a person makes it -- a line on the folded stack, through its layers. `line` and `moves` (a point on the side that moves) are in the base face's coordinates, where the whole flat stack lies; `direction`: valley turns the moving part towards the base face's front; `through` (optional): only the layers of these faces (e.g. one half: the other wing folds the other way, in the same step); a hinge for now (angle between 0 and 180). The stack must lie flat before the step (every fold closed so far is 180 degrees). The loader compiles it (`foldThrough.ts`):
        1. where every face lies on the base face's plane before the step: a reflection per flat fold closed so far
        2. each face it goes through, mapped there and cut by the line: a staying piece (keeps the face's name) and a moving piece (`<face>~<id>`); new points where the line crosses an edge (`x1`, `x2`, ...)
        3. every fold rebuilt on its pieces: a piece that keeps part of its fold edge keeps that fold on the sub-edge; a piece that keeps none hangs on its twin by a new fold along the line -- the moving piece turns, a staying one turns back (by the same angle, the same direction: it lies on the other side of the line); all of them turn about one line in space, at the height of the lowest layer crossed (`axisLift`, set only by the compiler), so stacked layers do not drift apart; a layer that would tear (moving, but hung on a staying layer or the other way round) is an error that names both
        4. the action becomes a fold action of the new folds; actions naming an old fold now name all its pieces' folds
- in 3D the sheet lies on the ground, its front facing up: `(x, y)` becomes `(x, 0, -y)`; each fold line's position in 3D follows from the folds before it, so the file never needs 3D coordinates
- lines: the outline shows only the sheet's own edges; a fold line is drawn once it is made (half way through its crease step, or when its fold starts)

### Versions

Every file carries `version`; the loader brings an older one up to the current version first, step by step (`foldVersions.ts`, the chain), then checks only the current version. A dropped older file is shown with a note "version 1 file, read as version 2" (the changes in its tooltip); the bundled files are written in the current version. A released step is never changed; a new change is a new version with its own step. Samples of every released version stay in the tests (`src/lib/origami/fixtures/`).

| Version | Change |
| --- | --- |
| 1 | points, faces, folds with a `step` number, optional step labels |
| 2 | folds without `step`; `steps` as lists of actions (fold, crease, flip, place, fold-through); the upgrade turns every `step` number into a fold action of that step and keeps the labels; flat folds and `layers` |

### What the loader checks

Every problem is listed (the page shows them), nothing throws:

- format, a known version (1 to current), a name
- every point is `[x, y]` with two numbers; every face has 3 or more known points, counter-clockwise
- exactly one base face
- every fold: a supported type, a line of two known points that is an edge of both its faces, valley or mountain, an angle from 0 to 180 (a flat fold exactly 180), `layers` a whole number from 0 to 16
- the folds form a tree from the base: every other face turns on exactly one fold and is connected to the base
- every step has actions; fold and crease name known folds, no fold is folded twice; flip's axis is x or y; place's turn and lift are numbers; fold-through has a unique id, a line of two different points, `moves`, a direction, an angle between 0 and 180, known faces in `through` -- and compiling it: the stack lies flat, the base face does not move, every face it crosses is convex there, no layer tears

## How it folds

The faces hang in frames, a hinge tree like the unfolding cube's (`cubeNet.ts`), but read from the file: each face's frame turns about its fold line inside its fixed face's frame. At the fold's progress T (animated towards the chosen step), a fold folded in step k is at `T - (k - 1)` of its angle (eased, between 0 and 1); a crease in step k closes in its first half and opens in its second. Flips and the final pose turn a `pose` group above the hinge tree, about the sheet's centre.

## The dodecahedron's net

- two "flowers": the base with its five petals, and the lid with four petals; a bridge face joins them
- step 1: the five petals rise around the base (a bowl); step 2: the four petals around the lid; step 3: the bridge and the lid swing over and close the solid
- the file was generated by mirroring pentagons across their edges and choosing a join where the flat net has no overlapping faces and the folded faces land on 12 different places
- `foldModel.spec.ts` checks: 20 corners all equally far from the centre (the cube: 8), **every face on its own place** (20 corners alone can be fooled: two faces on one spot still leave every corner there, which is how a first version shipped with two faces doubled and two places open), and no face passing through another at any stage

## Files

| File | What it does |
| --- | --- |
| `src/routes/(app)/origami/[[model]]/+page.svelte` | the page: model links, toolbar, step bar, play, drag and drop, problem list |
| `src/routes/(app)/origami/[[model]]/+page.ts` | the model from the address, the list of pages to prerender |
| `src/lib/components/OrigamiScene.svelte` | the viewport: builds and frames a model, folds it to the progress |
| `src/lib/origami/foldFormat.ts` | the file format (types) and its loader with the checks |
| `src/lib/origami/foldVersions.ts` | the version chain: one upgrade step per version, `upgradeFoldData` |
| `src/lib/origami/foldThrough.ts` | compiles fold-through actions into split faces and plain folds (`compileFoldThrough`, called by the loader) |
| `src/lib/origami/fixtures/*.v1.json` | samples of version 1 (kept, so old files keep loading) |
| `src/lib/origami/foldModel.ts` | builds the hinge tree in three.js, `setProgress` |
| `src/lib/origami/models.ts` | the bundled models (every `static/origami/*.json`) |
| `static/origami/*.json` | the bundled models |

Tests: `foldModel.spec.ts` (both models load, lie flat at 0, close when finished with every face on its own place, are not closed half way, fold without faces passing through each other -- the collision check is tested itself; a broken file lists its problems; a flat fold must be 180 degrees; no fold folded twice; the version chain: the version 1 samples read as the bundled files, the upgrade works on a copy and is idempotent, unknown versions are refused, the bundled files are current; the plane: the centre crease closes and opens and its line stays, the corners land on the centre line, the old corners stay where they were, the layers stack in order, every folding step ends flat, the flip, the fold in half upwards; the wings: all four layers of each half split, every wing piece turned 90 degrees against its keel, the tips apart, every piece moving rigidly with its keel or its wing (a piece turned the wrong way lies in the wing's plane too, so planes alone are not enough); finished: keel upright, wings nearly level on either side, above the ground at every stage of the wing step; fold-through on a single sheet, and the base face refused as the moving side).

## Adding a model

How to design one -- the rules, the conventions, how to compute the numbers, a checklist -- is in [origami-model-guide.md](origami-model-guide.md), written so a language model can follow it; the site serves it as `/llms.txt` (self-contained, links absolute: one link is enough for a language model).

1. write `static/origami/<id>.json` (or drop it on the page first to see the problems)
2. it appears in the list and gets its link `/origami/<id>`; add it to `ORDER` in `models.ts` (easy to hard: cube, dodecahedron, plane; the first is also plain `/origami`) to place it in the list
3. add it to the tests in `foldModel.spec.ts` with its number of corners (closing, every face on its own place, no collisions)

## Next

- flat fold-throughs (180 degrees): the moving layers' new order (they land reversed on top) worked out by the program -- then the plane's steps 2 and 3 can be written as fold-throughs too, without hand-mirrored creases and `layers`
- face colours per original face, so a split face's pieces keep one colour
