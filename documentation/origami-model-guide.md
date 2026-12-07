# Writing an origami model (guide for LLMs)

This guide is for a language model (or a person) asked to make a new foldable object for the origami page: a JSON file that the page loads, checks, and folds step by step in 3D. It covers what the file must contain, the rules the loader enforces, and how to work out the numbers. Read it whole before writing a file.

The site also serves this guide as plain text at https://kutaycoskuner.github.io/immersion/llms.txt (framed with what the site is and links to the example models, every link absolute): give a language model that one link. It is built from this file at build time (`src/routes/llms.txt/+server.ts`, `src/lib/llmsText.ts`), so this file is the one to edit.

The page and its viewer are described in [origami-page.md](origami-page.md). The rules below are taken from the loader (`src/lib/origami/foldFormat.ts`) and the fold-through compiler (`src/lib/origami/foldThrough.ts`); when they disagree with this guide, the code wins.

## 1. What you produce

- One JSON file: `static/origami/<id>.json`, where `<id>` is short, lowercase, hyphenated (`crane`, `paper-cup`). The id becomes the page link `/origami/<id>`.
- Always write the **current format version, 2**. Older versions still load (they are upgraded on the way in), but never write them.
- Numbers: plain decimals, rounded to 6 places (`2.414214`, not `1 + sqrt 2`). JSON has no expressions, so compute the coordinates first (a small script is the safest way, see section 7).
- The file describes a **flat sheet** (2D) and what happens to it. It never contains 3D coordinates: the 3D shape follows from the folds.

## 2. The model in one picture

```
points  -- named 2D corners of the flat sheet
faces   -- polygons made of those points; together they tile the sheet
folds   -- for every face but one: the edge it turns about, relative to its neighbour
steps   -- what a person does, in order: fold, crease, flip, place, fold-through
```

- The faces hang in a **tree**. One face is the `base`: it stays on the ground. Every other face turns about exactly one fold, an edge it shares with its parent (the fold's `fixed` face). When a face turns, every face hanging on it turns with it.
- The `folds` list says **what** can bend and **how far**. The `steps` list says **when**. A fold that no step folds stays open.

## 3. Conventions you must get right

- **The sheet**: x to the right, y up, any units (keep sizes around 1 to 10). The viewer centres the model by itself.
- **Front and back**: a face's corners are listed **counter-clockwise as seen from the front** of the sheet. That order defines the front. In 3D the sheet starts lying on the ground with its front facing up; a point `(x, y)` sits at `(x, 0, -y)`.
- **Counter-clockwise check**: the signed area must be positive. For corners `(x1, y1) ... (xn, yn)`: `sum over i of (x_i * y_(i+1) - x_(i+1) * y_i) > 0` (with `n + 1` meaning 1). If it is negative, reverse the list.
- **Valley and mountain** are relative to the **fixed face's front**: `valley` turns the moving face towards the fixed face's front (up, while the fixed face lies front-up); `mountain` turns it away. If the fixed face has itself been folded over (it lies front-down), valley turns down in the world. Think in the fixed face's own terms, never in world terms.
- **Angle** is how far the moving face turns, in degrees: 0 nothing, 180 folded flat onto the fixed face. For a solid, `angle = 180 - dihedral angle` of the solid (the angle between the two faces when it is finished).

| Solid | Dihedral angle | `angle` per fold |
| --- | --- | --- |
| tetrahedron | 70.528779 | 109.471221 |
| cube | 90 | 90 |
| octahedron | 109.471221 | 70.528779 |
| dodecahedron | 116.565051 | 63.434949 |
| icosahedron | 138.189685 | 41.810315 |

## 4. The file, field by field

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
		{ "label": "raise the front", "actions": [{ "do": "fold", "folds": ["fold-front"] }] }
	]
}
```

### Top level

| Field | Required | What it is |
| --- | --- | --- |
| `format` | yes | always `"immersion-fold"` |
| `version` | yes | always `2` |
| `name` | yes | shown on the page, any text |
| `unit` | no | a note on the scale, e.g. `"edge length 1"` |
| `points` | yes | object: point name → `[x, y]` |
| `faces` | yes | object: face name → face |
| `folds` | yes | list of folds (empty only if the sheet never bends) |
| `steps` | yes | list of steps, at least one |

### Points

- `"name": [x, y]`, two finite numbers. Names are free text; short ones read best (`p0`, `N`, `BL`).
- Two faces that share an edge must use **the same point names** for it; never two names at the same place.
- Do not start your own names with `x` followed by a number (`x1`, `x2`): the fold-through compiler uses those for the points it creates.

### Faces

- `"name": { "points": [...], "base": true }`: at least 3 known point names, counter-clockwise from the front.
- Exactly **one** face has `"base": true`.
- Keep every face **convex**. A concave face can work for plain folds, but a fold-through across it is refused.
- The faces should tile the sheet without overlapping in the flat state (the loader does not check this; overlapping faces look broken).

### Folds

| Field | Required | Rules |
| --- | --- | --- |
| `id` | yes | unique text; steps refer to it |
| `line` | yes | two point names that are **neighbouring corners of both** `fixed` and `moving` (a shared edge) |
| `fixed` | yes | the face that stays (the parent in the tree) |
| `moving` | yes | the face that turns, with everything hanging on it; never the base face |
| `direction` | yes | `valley` or `mountain` (section 3) |
| `angle` | yes | 0 to 180 |
| `type` | no | `hinge` (default): rigid faces on a shared edge, for solids. `flat`: paper folded flat; `angle` must then be exactly 180 |
| `layers` | no | flat folds only, whole number 0 to 16, default 1: how many layer gaps the face lands above its fixed face (section 6) |

The tree rule: every face except the base is `moving` in **exactly one** fold, and following `fixed` from any face must reach the base. No cycles, no second parent. Pick the tree yourself: a face can share edges with several neighbours, but only one of those edges is its fold; the others are just edges.

### Steps

A step is `{ "label": "...", "actions": [ ... ] }`. The label is the instruction a person reads (write it as one: "fold the two top corners to the centre crease"). All actions of a step happen at the same time; steps happen one after another. Five kinds of action:

| Action | Shape | What it does |
| --- | --- | --- |
| fold | `{ "do": "fold", "folds": ["id", ...] }` | these folds close to their angle and stay closed. Each fold can be folded by **one** fold action only |
| crease | `{ "do": "crease", "folds": ["id", ...] }` | these folds close and open again; the crease line stays drawn. This is the reference line a person makes before folding to it. A fold may be creased (one or more times) and folded later |
| flip | `{ "do": "flip", "axis": "y" }` | the whole piece turns over, 180 degrees about the sheet's centre line: `"y"` turns it left over right, `"x"` top over bottom |
| place | `{ "do": "place", "turn": { "x": 0, "y": -90, "z": 0 }, "lift": 0 }` | the pose of the whole piece: turned about the sheet's axes in degrees (x right, y up the sheet, z out of the front; applied x, then y, then z) and lifted in units. Use it to stand the finished piece the way it is shown. Usually the last step, or before a fold that should happen in that pose |
| fold-through | see section 6 | a fold through several layers at once, given as a line on the folded stack; the program splits the faces it crosses |

Flips and place turn about the centre of the sheet's bounding box. They do not change any fold; folds after them still work.

## 5. Making a solid (a polyhedron)

1. **Draw the net**: lay the solid's faces out flat, edge to edge, with no overlaps. Compute the corners exactly (for regular polygons: centre plus radius times `(cos, sin)` of the corner angles; across an edge, a neighbour is the face mirrored in that edge's line).
2. **Choose the base**: a central face, so the net hangs evenly around it.
3. **Choose the tree**: every other face hangs on one neighbour across one shared edge. Short branches fold more cleanly than one long chain.
4. **Every fold is a `hinge`, `valley`, with `angle = 180 - dihedral`** (the table in section 3). Valley everywhere gives a solid with the sheet's front inside.
5. **Group the folds into steps** the way a person would: raise everything around the base first, then close the lid.
6. **Check that it closes**: when every step is done, the solid has its known number of corners and no two faces land in the same place. A wrong net or a wrong tree typically leaves two faces doubled and a hole elsewhere. See the dodecahedron in [origami-page.md](origami-page.md) and its tests.

## 6. Making paper (flat folds)

Paper models fold the sheet flat, layer on layer. They are harder: a crease made through a folded stack cuts **every layer** it crosses, each in a different place on the flat sheet.

### Plain flat folds (written by hand)

1. **Draw every crease the finished piece needs on the flat sheet.** The faces are the regions between creases. Choose the sheet's size so creases end on corners or on each other: loose strips and slivers only make more faces. (The plane's sheet is `2` wide and `1 + sqrt 2` high so its slanted creases end exactly on the bottom corners.)
2. **Each crease segment between two faces is one flat fold** (`type: flat`, `angle: 180`). Choose which face of the two is `fixed` so the tree holds.
3. **Mirror creases through layers.** When a crease is folded while another layer lies on top (folded there earlier), that layer is creased too, but on the flat sheet its crease is the crease line **reflected in every fold line that layer was folded over**. Compute it (section 7), split that layer's face there, and give each part its own fold.
4. **A part that must stay put** while its parent folds away gets a fold of its own that turns it back onto where it lay (`mountain` against its parent's `valley`, or the other way round, `layers: 0`). The plane's `tip` faces are this case.
5. **`layers`**: a flat-folded face lands that many layer gaps (0.004 each) above its fixed face, on the side it folds to. Use `1 +` the number of layers already lying on that spot of the fixed face; use `0` for a part that only turns back level with its neighbour. Wrong counts show as flickering or as one layer showing through another.
6. **Creases first**: when a person needs a reference line (folding a corner "to the centre line"), add a `crease` step for that line before the folds that use it.
7. **Turning over** (`flip`) is often clearer than a mountain fold: "turn the paper over, then fold in half" reads better than a mountain fold, and it keeps the piece folding upwards, above the ground.

### Fold-through (the program does the mirroring)

```json
{ "do": "fold-through", "id": "wing-left", "line": [[0, 2.414214], [-0.480217, 0]], "moves": [-0.9, 0.05],
  "direction": "valley", "angle": 90, "through": ["body-left", "side-left", "flap-left", "tip-left"] }
```

- `id`: unique among fold-throughs. Pieces that move are renamed `<face>~<id>`.
- `line`: two points on the fold line, **in the base face's coordinates**: where everything lies once the stack is flat on the base face (the base face's own points are unchanged; every other layer is reflected through the flat folds already made).
- `moves`: any point on the side of the line that moves (not on the line). The base face may not lie wholly on that side (if the line crosses it, it is split like any other face and its staying part stays the base).
- `direction`: relative to the **base face's front**: `valley` turns the moving part towards it.
- `angle`: between 0 and 180, exclusive. A flat (180) fold-through is not built yet; use 90 or so for wings, flaps and fins that stand out.
- `through` (optional): the original face names whose layers it goes through; leave it out to go through every layer. Use it when two halves lie in one stack but fold different ways (each wing through its own half's faces, in the same step, one `valley` and one `mountain`).
- Conditions: every fold closed before this step must be flat (angle 180), so the stack lies in one plane; every face the line crosses must be convex there; a layer may not be hung on a layer that goes the other way (the error names both faces: add or remove them from `through`).
- A good fold-through line is one a person can find: from a corner to a corner, or the line that lays one edge onto another. Such folds need no crease step first.

## 7. Computing the numbers

- **Reflection of a point `P` in the line through `A` and `B`** (to place a folded corner, or to mirror a crease into a lower layer):
    - `d = (B - A) / |B - A|`
    - `P' = A + 2 ((P - A) · d) d - (P - A)`
- **Where a line meets an edge**: solve `A + t (B - A)` on the line, with `0 <= t <= 1` for a point on the edge.
- **The bisector of an angle at a corner** (the line that lays one edge onto another): the sum of the two edges' unit directions.
- **Round to 6 decimals** when writing, and use the same rounded numbers everywhere a point appears.
- Write a small script (Python or JavaScript) that computes the points, builds the faces and folds and writes the JSON, rather than typing numbers. It keeps the file consistent and lets you change one size and regenerate. The plane was made this way.

## 8. Checking your file

1. **Drop it on the page** (`/origami`, drag the `.json` file anywhere): it is checked, and every problem is listed with the face, fold or step it concerns. Fix them all, then step through it with the step buttons and look from several sides.
2. **Common problems and their fixes**:

| Message (part) | Fix |
| --- | --- |
| `corners must run counter-clockwise` | reverse that face's point list |
| `line a-b is not an edge of the ... face` | the fold's two points must be neighbours in both faces' lists; split a face or pick the shared edge |
| `moves on more than one fold` | a face is `moving` twice; keep one, the other edge is just an edge |
| `is not connected to the base by folds` | a branch of the tree is missing its fold; add it |
| `a flat fold lays the face flat: angle must be 180` | a `flat` fold with another angle: make it `hinge`, or 180 |
| `is already folded in step n` | a fold is in two fold actions; fold once (crease as often as you like) |
| `is not flat: a fold-through needs the stack lying flat` | a hinge fold closed before the fold-through; move the fold-through earlier, or make that fold flat |
| `the base face ... would move` | `moves` is on the base face's side; put it on the other side |
| `is not convex where the line crosses it` | split that face into convex parts |
| `would tear from` | a layer and the layer it hangs on go different ways; name both in `through`, or neither |

3. **What to look at**: no face passing through another, nothing below the ground (use `flip` and `place` to fold upwards), solids closing without gaps, layers not flickering (check `layers`).
4. **Add it to the project**: put the file in `static/origami/`, add its id to `ORDER` in `src/lib/origami/models.ts` (easy to hard), and add tests in `src/lib/origami/foldModel.spec.ts`: for a solid, its number of corners when closed; for paper, what each important step must achieve (a corner on a line, layers in order, pieces moving with their part). Run `pnpm test:unit --run`.

## 9. Before you hand it over

- [ ] `format` is `"immersion-fold"`, `version` is `2`, `name` is set
- [ ] every face counter-clockwise, convex, at least 3 points; exactly one base
- [ ] every non-base face is `moving` in exactly one fold, along an edge it shares with its `fixed` face
- [ ] solids: hinge, valley, `angle = 180 - dihedral`; paper: flat, 180, `layers` worked out
- [ ] creases through stacked layers mirrored into each layer, or written as a fold-through
- [ ] every step has a person-readable label and at least one action; no fold folded twice
- [ ] fold-throughs: base-face coordinates, `moves` off the line, flat stack before, `through` where halves differ
- [ ] numbers rounded to 6 decimals, computed by a script
- [ ] dropped on the page without problems, stepped through, looked at from several sides
