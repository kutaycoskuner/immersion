# Pixel world page

The techniques one by one, with their code and how the first pixel study did them: [Pixel world: the techniques in its shaders](pixel-world-explained.md). This page is the reference.

The pixel world page (`/pixelworld`): a small 3D world that looks like drawn pixel art, inspired by [t3ssel8r](https://www.youtube.com/@t3ssel8r)'s awesome work. It grows step by step; step 1 is a flat field of grass that reacts to light, with a small stone ruin to throw shadows on it.

## What makes the look

- **light in levels**: every surface has a *ramp*, six picked colours from its darkest shadow to its brightest light. A pixel's light is counted in whole levels and the ramp gives the colour, so there are no gradients, only steps. The hue turns along a ramp: shadows towards blue, light towards yellow
- **grass lit at its foot**: a tuft is a small sprite that takes the light of the ground it stands on. Its plain pixels have exactly the ground's colour and melt into it; what you see of the grass is where the light changes -- the edge of a shadow, a cloud or the lamp follows the blades
- **shade**: a pixel can be a little before or behind its light level (a light blade is one level ahead, a dark one behind). It never mixes colours, it only moves the pixel over the next step sooner or later
- **flat patches, single blades**: most tufts are one colour with the ground, so the field is wide, flat patches of two or three greens. A few tufts stand out: each blade one flat colour, a level lighter or darker than the ground (a tuft is 40 x 40 pixels, a blade is a leaf up to 4 wide and 17 tall, after the first pixel study's `grassblades01-128.png`). They grow in bunches with calm grass between; too many of them, random brightness per tuft or fine noise turn the field into grain
- **pixel for pixel**: a tuft's foot is put on a whole picture pixel and its size is a whole number of them, so sprites are never sampled in between
- **no crawling**: the camera is orthographic and moves in whole picture pixels; the rest is given back when the picture is scaled up. Panning moves the same picture instead of drawing a new one
- **edges**: the objects have a dark outline where something lies further back, and a light line where two faces fold, each one pixel wide
- **wind**: gusts travel over the field and bend the tufts by whole pixels, eight steps a second; bent grass catches more light

## A frame

| Pass | Writes | Shader |
| --- | --- | --- |
| 1 sun | the objects' depth as the sun sees them, for their shadows | three's basic material |
| 2 surfaces | three textures at picture size: ramp and shade; normal; position | `ground-frag`, `grass-frag`, `object-frag` |
| 3 light | a colour and a light level for each pixel | `light-frag` |
| 4 final | the edges, scaled up to the screen | `final-frag` |

The surfaces know nothing about light, and all the light is in one shader. A new surface (water, a tree) only has to write its three textures to be lit, shaded and clouded like the rest.

## The panels

- **shader** (left): the stages and the live editor of the [pixel shader page](pixel-shader-page.md). `levels` shows the light alone; `light` is the shader to play with first (`PATCHES`, `LAMP_REACH`, `LAMP_STEPS`, `LAMP_TINT`, the clouds)
- **world** (top right):
    - weather: sunny, cloudy, windy, rain, storm, snow. Picking one also sets clouds and wind, which can be moved afterwards. It changes over a few seconds; snow covers the ground in about half a minute and melts faster
    - hour: the sun from 6 to 18, low and orange at both ends; the moon at night. **run** lets a day pass in 30 seconds
    - lamp: its strength, and whether it is off, circles, or follows the mouse. In full sun it is hardly seen
    - clouds: how much of the field their shadows take
    - wind
    - show: hides the stones (with their shadows) or the flowers, to look at the grass alone. **quads** shows what the grass is made of: some tufts get a yellow frame around the square they are drawn on, its see-through part filled dark. All kept in this browser
    - pixel: how many screen pixels a picture pixel has
    - grass: the square a tuft is drawn on, 24 to 96 pixels. Smaller tufts stand closer, so the field stays as full
    - blade: how thick the blades are

**Camera**: W A S D or a drag moves it over the ground, Q E turns it by 30 degrees, R F or the wheel zooms in steps, all eased. Its pitch is fixed. The gizmo still gives free views; the next Q or E brings the pitch back, and its last button the starting view.

The gizmo's button switches to perspective. There, distances change the size of things, so panning does crawl a little.

## Changing the world

- colours: `RAMPS` in `palettes.ts`, six per surface
- grass: `SPRITES` in `sprites.ts`, a list of blades each (foot, height, bend, width, light or dark; on a square of `SKETCH` = 64, scaled to the panel's size); `weight` is how often one is planted, `bunches` keeps it to the lush places (`BUNCH_EVERY` and `lush` in `world.ts`)
- objects: `OBJECTS` in `world.ts` (box, column, rock; place and turn), `RUIN_SCALE` for all of them together
- the day: `sun.ts`
- a weather: an entry in `WEATHERS` in `weather.ts`
- a slider: an entry in `settings.ts` and its use in the scene

## Files

| File | What it does |
| --- | --- |
| `src/routes/(app)/pixelworld/+page.svelte` | the page: picture, shader panel, settings |
| `src/lib/components/PixelWorldScene.svelte` | builds the scene, sets the uniforms, runs the four passes, camera |
| `src/lib/components/PixelWorldSettings.svelte` | the world panel |
| `src/lib/pixelworld/` | `palettes`, `sprites`, `world`, `sun`, `weather`, `settings`, `stages`: what there is, as data |
| `src/lib/viewGizmo/pseudoIsometric.ts` | the camera's movement, turns and zoom steps |
| `src/lib/materials/pixelworld.mat.ts`, `src/lib/shaders/pixelworld/` | the materials and their shaders (GLSL 3) |
| `src/lib/stores/pixelWorld.ts` | `WORLD` (the settings), `WORLD_BENCH` (stages and editable shaders) |

Tests: `src/lib/pixelworld/pixelworld.spec.ts` (a colour per level, sprites of the right size and the right way up, a day without jumps, the field covers the ground).

It needs WebGL 2 with float render targets.

## Limits

- the lamp throws no shadows
- only the objects throw shadows, within 16 units of the middle
- the field ends 22 units from the middle; zoomed far out, its edge shows

## Next

- water with reflections
- hills under the grass, trees with leaves made as the grass is
