# Pixel world: the techniques in its shaders

One section per technique: the problem it solves, the code that does it, how the first pixel study (`/pixel`) did it, and the values to play with. The names are those of the first study's notes. What the page offers and where its files are: [pixel world page](pixel-world-page.md).

The look is inspired by [t3ssel8r](https://www.youtube.com/@t3ssel8r)'s awesome work.

![The finished picture](images/pixel-world/final.png)

## Overview

| Technique | Shader | First study (`/pixel`) |
| --- | --- | --- |
| [GPU instancing](#gpu-instancing) | `grass-vrtx` | the same |
| [Billboarding](#billboarding) | `grass-vrtx` | camera axes in the world, not aligned to pixels |
| [Alpha cutout](#alpha-cutout) | `grass-frag` | the same, from a PNG |
| [Accent grass](#accent-grass) | `grass-frag`, `sprites.ts` | on the to-do list |
| [Wind sway](#wind-sway) | `grass-frag` | sine on the quad's upper corners |
| [Color pass from ground to grass](#color-pass-from-ground-to-grass) | `grass-frag`, `light-frag` | light calculated twice, in the ground's and the grass' shader |
| [Deferred shading](#deferred-shading) | the three surface shaders, `light-frag` | each material lights itself |
| [Color quantization](#color-quantization) | `light-frag` | the light per channel, times a base colour |
| [Flat patches](#flat-patches) | `light-frag` | a height map texture on the ground |
| [Object shadows](#object-shadows) | `light-frag` | on the to-do list |
| [Cloud shadows](#cloud-shadows) | `light-frag` | on the to-do list |
| [Point light](#point-light) | `light-frag` | no falloff with the distance |
| [Weather](#weather) | `light-frag` | on the to-do list (rain) |
| [Rain and snow: stateless particles](#rain-and-snow-stateless-particles) | `rain-*`, `snow-*` | on the to-do list (rain) |
| [Outlines: depth and normal edges](#outlines-depth-and-normal-edges) | `final-frag` | white, from both sides of the edge |
| [Pixelation](#pixelation) | `final-frag` | the same idea, at half resolution |
| [Pseudo-isometric camera, pixel snapping](#pseudo-isometric-camera-pixel-snapping) | `pseudoIsometric.ts`, `PixelWorldScene.svelte`, `final-frag` | on the to-do list |

The passes of a frame, all but the last at picture resolution (about 400 x 225 on a 1600 x 900 window):

```
1 sun       the objects' depth from the sun         -> uTexSun
2 surfaces  ramp + shade | normal + object | position -> uTexSurface, uTexNormal, uTexPosition
3 light     reads all of the above                   -> uTexLight (colour, level in alpha)
4 final     outlines, upscaling                      -> screen
```

Rain and snow are drawn in pass 2 with the other surfaces.

The **stage** buttons of the shader panel show each of these textures.

## The grass

### GPU instancing

10 000 tufts as 10 000 meshes would be 10 000 draw calls. They are one `InstancedBufferGeometry` instead: one quad, drawn once per tuft in a single call. What differs is an attribute per instance:

```glsl
in vec3 foot;     // where it stands
in float sprite;  // which tile of the sprite texture
```

As in the first study (`instancePos`), the positions are a plain attribute instead of three.js' `instanceMatrix`, since a tuft has no rotation or scale.

### Billboarding

The quad always faces the viewer. The first study built the camera's `right` and `up` in world space and placed the corners with them. That is correct in 3D, but the corners land anywhere between two picture pixels, so the texture is sampled off its grid and flickers.

Here the quad is built **on the screen**. Only the foot is projected; the corners are added as whole pixels:

```glsl
vec4 clip = projectionMatrix * viewMatrix * vec4(foot, 1.0);
vec2 at = round((clip.xy / clip.w * 0.5 + 0.5) * uPicture); // the foot, on a whole pixel
at += vec2(position.x, position.y) * size;                  // size: a whole, even number
```

One sprite pixel is now exactly one picture pixel. The depth needs care: a quad on the screen has no depth of its own, so `z` is taken from the same point raised in the world. The tuft then stands upright for the depth test, and stones cut it where they should.

### Alpha cutout

The blades are cut out of the quad with `discard`. No blending: a blended pixel would be a colour outside the palette, and transparent quads would have to be sorted from back to front. With `discard` the depth buffer sorts them.

```glsl
vec4 pixel = texelFetch(uSprites, at, 0);
if (pixel.r < 0.5) discard;
```

`texelFetch` reads one texel by its integer coordinates: no filtering, no mipmaps, no bleeding between neighbouring tiles.

The texture holds **no colours**. Red is the ramp (which palette), green the shade (an offset in light levels), blue marks a flower, so it can be hidden. It is drawn at load from the list of blades in `sprites.ts`, in the leaf shape of the first study's `grassblades01-128.png`. **quads** in the world panel shows the squares:

![Some tufts with their quads shown](images/pixel-world/quads.png)

### Accent grass

Most tufts have shade 0: they get the ground's colour and only show at the edge of a light. The accents are the few with light (`+1`) and dark (`-1`) leaves. The offset is a whole level, so an accent is always exactly one palette step away from the ground, in sun and in shadow.

They are planted where a low-frequency noise is high (`lush` in `world.ts`), so they come in bunches with calm grass between. Spread evenly, they turn into grain. They are only a little taller than the plain blades: much taller ones look like another plant, most of all zoomed out.

### Wind sway

The first study moved the quad's upper corners by `sin(time)`. Moving corners shears the texture by parts of a pixel. Here the quad stands still and each **row** of the sprite is shifted by a whole number of pixels:

```glsl
float gust = smoothstep(0.45, 0.85, noise(vFoot.xz * 0.28 - uWindDirection * time * GUST_SPEED * 0.28));
float lean = round((gust * 3.2 * vAcross + flutter) * uWind * height * height * uSpriteSize * 0.17);
float x = floor(vPixel.x) - lean;
```

- **gust**: noise scrolled over the field. Neighbours get similar values, so a wave travels through the grass instead of every tuft swaying on its own
- **vAcross**: how far the wind blows to the right of the view, -1 to 1. Turn the camera to the other side and the grass leans to the left
- **height * height**: the foot stands still and the tip moves most, so a blade bends in a curve. With `height` alone it would lean over in a straight line
- **time in steps**: `floor(uTime * 8.0) / 8.0`, eight poses a second, like drawn animation
- a gust also raises the shade: bent blades catch more light

### Color pass from ground to grass

The main trick of the look: a tuft has the colour of the ground it stands on, and the whole tuft has one colour.

The first study passed the ground's texture and the light to the grass shader and did the ground's calculation again, in the vertex shader, so that all pixels of a leaf agree. It works, but the same formula lives in two shaders and has to be kept the same.

Here the grass does not calculate light at all. It writes the **ground's** normal and the **foot's** position into the surface textures, for each of its pixels:

```glsl
flat in vec3 vFoot;

outNormal = vec4(0.0, 1.0, 0.0, 0.0); // the ground's, not the quad's
outPosition = vec4(vFoot, 1.0);       // the foot, not this pixel
```

The light shader gets the same input for every pixel of a tuft, and for the ground below it, so the same colour comes out. In the `position` stage each tuft is one plain colour:

![Stage position](images/pixel-world/position.png)

It is also why a shadow's edge looks like grass: a tuft is either lit or not, as a whole, and its blades reach over the border.

## The light

### Deferred shading

The surface shaders only describe, they do not colour. One draw writes three float textures at once (multiple render targets, the "G-buffer"):

```glsl
layout(location = 0) out vec4 outSurface;  // ramp id (0: nothing), shade in light levels
layout(location = 1) out vec4 outNormal;   // normal, and 1 for an object
layout(location = 2) out vec4 outPosition; // where it is lit
```

`light-frag` then runs once per picture pixel and reads them with `texelFetch`.

- **one light shader**: sun, lamp, clouds and quantization are written once. Water or a tree gets all of it by writing these three outputs
- **overdraw is cheap**: tufts cover each other many times over, but only the visible one is lit
- **cost**: three float textures. Transparency does not fit in, since there is one surface per pixel

![Stage ramps](images/pixel-world/ramps.png)

### Color quantization

The first study quantized the light per channel and multiplied it with a base colour:

```glsl
floor(lighting * 5.0) / 5.0 * baseColor
```

The steps are discrete, but the colours are only a darker or brighter version of the same green, and red, green and blue can step at different places.

Here the light is **one number**, and the level is an **index** into a palette:

```glsl
float light = (uAmbient + direct + lamp * 0.7) * float(LEVELS);
int level = clamp(int(floor(light + shade)), 0, LEVELS - 1);
vec3 color = uRamps[(int(ramp) - 1) * LEVELS + level];
```

So each step is a picked colour. The ramps are **hue-shifted**: shadows turn blue, light turns yellow.

| Level | 0 | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- | --- |
| Grass | `#1b3a3f` | `#24554a` | `#33734b` | `#4f9450` | `#7fb454` | `#b5d365` |

`shade` is added **before** the `floor`. It never mixes colours, it moves the border: +1 is one step up, +0.5 reaches the next step sooner. Sprites, worn stone pixels, patches and wind all work through this one number.

At 15:30 without clouds and lamp, sunlit grass gets `(0.22 + 0.588 * 0.72) * 6 = 3.86`, level 3; in a stone's shadow `0.22 * 6 = 1.32`, level 1.

![Stage levels](images/pixel-world/levels.png)

The ramp's colours are then tinted by the time of day (`uLitTint`, `uShadeTint`). Try it: `LEVELS` is fixed by the palette, but `floor(light + shade)` can be changed to `floor((light + shade) / 2.0) * 2.0` for half as many steps.

### Flat patches

Value noise: random numbers on a grid (`hash`), blended smoothly between (`noise`). It is added to the shade of the grass:

```glsl
shade += (noise(p.xz * 0.2) * 0.8 + noise(p.xz * 0.5 + 5.0) * 0.2 - 0.5) * PATCHES;
```

After the `floor`, smooth noise becomes flat areas with a clear border. Its **frequency** decides the look: 0.2 means one hill every 5 units, so wide patches. Each finer octave frays the borders, and one near the size of a tuft is grain.

Try it: `PATCHES` 1.7 to 4.0 or 0.0; `p.xz * 0.2` to `0.08`.

### Object shadows

A shadow map. Pass 1 draws the objects from the sun with an orthographic camera and keeps only the depth:

![Stage sun](images/pixel-world/sun.png)

The light shader moves each position into that picture and compares:

```glsl
vec3 at = (uSunMatrix * vec4(p + normal * 0.06, 1.0)).xyz;
return at.z - 0.0006 > texture(uTexSun, at.xy).r ? 0.0 : 1.0;
```

- something nearer to the sun at that spot: shadow
- `normal * 0.06` and `0.0006` are the **bias**. Without it a surface shadows itself in stripes (shadow acne), since the map is coarser than the surface; with too much the shadow comes loose from the object
- the result is 0 or 1, with no soft edge (no PCF). A hard edge is what we want here
- `p` is the tuft's foot, so shadows fall on the grass as a whole

Try it: remove `sunReaches(p, normal) * ` in `main()`; set both bias values to 0.

### Cloud shadows

There are no clouds, only their shadows: noise in three octaves that drifts over the field and is cut with a `smoothstep`.

```glsl
vec2 at = p.xz - uSunDirection.xz / max(uSunDirection.y, 0.3) * p.y;
float cover = clumps(at * 0.11 - uWindDirection * 0.055 * uCloudTime + 20.0);
```

The first line follows the sun's ray from the point down to the ground, so a shadow runs up a column slanted, as a real one would. The `smoothstep` gives a narrow soft edge, which the quantization turns into one or two steps.

### Point light

The lamp. `N · L` as in the first study, plus a falloff that reaches zero at `LAMP_REACH`:

```glsl
float near = clamp(1.0 - length(toLamp) / LAMP_REACH, 0.0, 1.0);
float facing = max(dot(normal, normalize(toLamp)), 0.0) * 0.7 + 0.3;
float lamp = near * near * facing * uLampStrength * 2.2;
```

It works twice: it raises the **level**, and it mixes in a warm colour, which has steps of its own (`LAMP_STEPS`). Otherwise the tint would bring a gradient back.

Try it at 23:00 with the lamp on **pointer**: `LAMP_REACH` 5.0 to 10.0, `LAMP_STEPS` 4.0 to 1.0.

![Stage lit](images/pixel-world/lit.png)

## The weather

### Weather

A weather is a row of numbers (`weather.ts`): clouds, wind, factors for the sun and the ambient light, a tint, how much rain and snow. The scene keeps the current numbers and eases them towards the picked weather, so nothing switches: rain starts drop by drop.

| Storm | Snow |
| --- | --- |
| ![Storm](images/pixel-world/storm.png) | ![Snow](images/pixel-world/snow.png) |

- **overcast**: the sun gets weaker and the ambient light stronger, as a cloudy sky spreads the light. Shadows lose a level or two of depth
- **wet ground**: the shade goes down by 0.45 of a level, for grass and stone only
- **snow cover**: no new geometry. Where a noise lies below the cover, the pixel takes **another ramp**:

```glsl
if (height < uSnowCover * 1.15 - 0.12) {
	ramp = SNOW_RAMP;
	shade = shade * 0.5 + 0.9; // snow throws light back
}
```

As the cover rises, the patches grow together. The position is the tuft's foot, so grass turns white tuft by tuft; accent blades and flowers carry a mark in the surface data and look out of the snow. Stones only get it where their normal points up.

- **lightning**: light added to every surface for a moment, before the quantization. Two pulses and then at least 4 seconds of pause, since fast flashing can trigger seizures; with the system's "reduce motion" setting there is none

### Rain and snow: stateless particles

No list of particles is kept or updated. Every drop has four random numbers, and the vertex shader works out where it is from the time alone:

```glsl
float clock = uTime / (fall + SPLASH) + random.x;  // its own start
float t = fract(clock) * (fall + SPLASH);          // seconds into this fall
vec2 spot = (hash2(random.zw * 91.7 + mod(floor(clock), 512.0)) - 0.5) * FIELD; // a new place each time
```

`fract` gives the position in the fall, `floor` counts the falls and picks a new place for each.

- **one pixel wide**: the quad is the box around the streak, in whole picture pixels, and the fragment shader keeps one pixel per row: how a pixel artist draws a steep line
- **splash**: the last 0.2 seconds of each fall, two small drawings
- **lit like everything else**: drops and flakes write surface data with ramps of their own. They get dark at night and shine near the lamp, without any code for it
- **depth tested**: they disappear behind stones

Try it in `rain`: change the `vec2(2.0, 1.0)` of the splash; in `light`: the snow's `0.6` and `1.9` for larger or smaller patches.

## The picture

### Outlines: depth and normal edges

Screen-space, as in the first study: each pixel looks at its four neighbours. A jump in **depth** is an outer edge, a turn of the **normal** an inner one.

What changed:

- **one pixel wide**: `abs(centerDepth - d)` is true on both sides of an edge, which makes two pixels. Here only the nearer side draws the outline (`back > STEP_BACK`, with its sign), and only the side that faces up more draws the fold
- **a factor instead of a colour**: the outline is the pixel's own colour times 0.55, the fold times 1.28, so a line belongs to its material
- **no second depth pass**: the first study needed the objects' depth and the scene's depth to drop normal edges hidden behind grass. Here the normal texture's alpha says "object", and it is written with the same depth test as everything else, so a hidden object is simply not in it
- **distance from the position**: `dot(position - uEye, uForward)`, so no depth linearization

| `lit`, without | `final`, with |
| --- | --- |
| <img src="images/pixel-world/no-edges-close.png" width="320" alt="The column without edge lines"> | <img src="images/pixel-world/edges-close.png" width="320" alt="The column with edge lines"> |

The normals it reads; the grass is one colour, so it never gets an edge:

![Stage normals](images/pixel-world/normals.png)

Try it in `final pass`: `OUTLINE_DARK` to 0.0, `FOLD_LIGHT` to 2.0, `STEP_BACK` to 0.05.

### Pixelation

As the first study ended up doing: no pixelation filter at the end, but all passes drawn at picture resolution and the last one scales up. A filter over a full-size picture would throw most of its work away, and lines thinner than a pixel would come and go.

```glsl
ivec2 at = ivec2(floor((gl_FragCoord.xy - uScreen * 0.5) / uPixel + picture * 0.5 + uShift));
```

`uPixel` is a whole number, so all pixels are the same size. Measured from the middle, so the picture does not move when the window's size changes.

### Pseudo-isometric camera, pixel snapping

The camera of the Unity tutorial [pseudo-isometric camera](https://kutaycoskuner.github.io/blog/tutorials/20251114-unity_pseudoisometric/) (`src/lib/viewGizmo/pseudoIsometric.ts`). Its pitch is fixed and it has three transforms:

| Transform | Keys | How |
| --- | --- | --- |
| planar movement | W A S D, or drag | along the camera's right and forward without their vertical part |
| quantized-step rotation | Q E | 30 degrees a press, around the target |
| quantized-step zoom | R F, or the wheel | 0.2 a press, from 0.4 to 2 |

The steps are discrete, the way between them is eased. The tutorial's `lerp(current, target, speed * dt)` is slightly faster or slower depending on the frame rate; this form is not:

```ts
a + (b - a) * (1 - Math.exp(-LERP_SPEED * dt));
```

Two things differ from the tutorial: the camera is **orthographic** (a tuft has the same size everywhere, so one sprite size fits the whole field), so the zoom changes the height it sees instead of its distance.

**Grass redrawn per zoom.** A sprite scaled by 0.7 loses some of its rows and columns and turns into grain. The blades are strokes, not an image, so they are drawn again at the size the zoom needs, and a sprite pixel stays a picture pixel at every level.

**Pixel snapping.** At this resolution a camera moved by half a pixel changes which pixels an edge falls on, and everything crawls. So it is snapped to whole picture pixels along its own right and up:

```ts
shift.set(x - Math.round(x), y - Math.round(y)); // x, y: the camera's position in picture pixels
camera.position.addScaledVector(right, -shift.x * unit).addScaledVector(up, -shift.y * unit);
```

The rest goes to `final-frag` as `uShift` and is added when scaling up, in **screen** pixels. The picture is drawn one pixel larger on each side so there is something to show at the border. Panning is smooth, and the same picture pixels move along.

In perspective (the gizmo's button) sizes depend on the distance, so there is no single pixel grid to snap to, and it crawls a little.

## From the first study's list, still open

- nature objects: trees (leaves could use the grass' technique: billboards lit with the normal and position of the tree's shape)
- nature objects: water (writes the three surface outputs; reflections need a pass of their own)
- nature objects: falling leaves
