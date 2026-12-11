# Wave page

The wave page (`/wave`): a point of the complex plane moving with time, `z(t) = Re(t) + i Im(t)`, drawn along a time axis with its three projections -- the base for the coming Euler and Fourier pages. Same layout and controls as the [transformations page](transformations-page.md): the panel and the description on the left, the viewport on the right, the gap between them draggable.

## Use

- **presets** (top of the panel): `complex exponential` and `square wave (Fourier, 3 terms)`; a preset is lit while the formulas are still its own, a click starts from it again
- **time bar**: ▶ runs t from 0 to 4 and over again (1 unit a second), ❚❚ stops; drag the bar to set t
- **formulas**: `Re(t) =` and `Im(t) =`, typed in the function plotter's language (from imge):
    - numbers, `t`, `+ - * / ^` (`^` right to left; `-t^2` is `-(t^2)`), parentheses
    - multiplication without `*`: `2t`, `3(t+1)`, `t sin(t)`; names are whole words, so `at` is one name: write `a*t`
    - functions `sin cos tan asin acos atan sinh cosh tanh exp ln log sqrt abs floor ceil round sign`, `min max pow` with two values; constants `pi e tau`; an `f(t) =` in front is skipped
    - a mistake is marked red with what is wrong and where; the viewport keeps nothing drawn until it is fixed
- **parameters**: every other name in the formulas gets a slider and a field to type its value; `omega` shows as ω. A preset brings its ranges (a: -0.5 to 0.5, ω: 0 to 2π); a new name gets -5 to 5, starting at 1
- **viewport**: drag to orbit, wheel to zoom, right drag to pan, the [viewport gizmo](viewport-gizmo.md)
- the state (formulas, parameters, t) is kept while you visit other pages

## What it shows

- the curve z(t) for t from 0 to 4, along the time axis: **t to the right, Im up, Re towards the viewer** (green, a thin tube)
- its three projections, each on a plane that leaves one coordinate out:

| Projection | Plane | Colour | For e^(iωt) |
| --- | --- | --- | --- |
| (Re, Im) | front plane, at t = 0 | sand | the circle the point runs on (a spiral when a ≠ 0) |
| (t, Re) | floor | blue | cos ωt |
| (t, Im) | back wall | red | sin ωt |

- the moving point at time t (white): its arrow from the t axis (z(t) itself, turning), the same arrow on the front plane from the origin, dashed lines to its three projections and a dot on each
- the planes reach past the curve's widest point (at least 1.5, whole units), so a spiral that widens stays on them; faint grid lines every unit; labels t (with 1 to 4), Im, Re
- a formula that is not defined somewhere (e.g. `ln(abs(t - 2))`) breaks the curve there instead of drawing a jump

## Notation

The description explains every symbol it uses, one line each:

| Symbol | Meaning |
| --- | --- |
| t | time: the axis to the right; the bar sets it |
| i | the imaginary unit, i² = -1; multiplying by i turns an arrow a quarter turn (90°) to the left |
| z = Re z + i Im z | a complex number: a point of the complex plane; Re z (real part) along the real axis, Im z (imaginary part) along the imaginary axis; z(t) is the point at time t |
| \|z\| | the arrow's length, sqrt((Re z)² + (Im z)²) |
| e | Euler's number, about 2.718; e^x the exponential; e^(iθ) = cos θ + i sin θ is the arrow of length 1 at the angle θ (Euler's formula) |
| ω (omega) | the angular speed in radians per unit of time: the angle at time t is θ = ωt; one turn (2π, a full circle; π is half of one) takes 2π/ω |
| a | the growth rate: e^(at) is the arrow's length at time t; grows for a > 0, shrinks for a < 0, stays 1 for a = 0 |
| cos, sin | the two parts of an arrow of length 1 at an angle: cos along the real axis, sin along the imaginary axis |

## The description

Euler's formula `e^((a+iω)t) = e^(at) (cos ωt + i sin ωt)`; the notation (t, i, z with Re z and Im z, |z|, e and e^(iθ), ω with one turn 2π/ω, a, cos and sin, each in a line); the three projections in their colours, the point and its projections at the bar's time (with |z|), the parameters' values with one turn's time 2π/ω, how to type your own, and what comes next (Fourier: turning arrows added tip to tail).

## Presets

`src/lib/wave/waves.ts`, as data: id, label, `re`, `im`, and each parameter's value, range and step. A new preset is an entry there.

- **complex exponential**: `e^(a*t)*cos(omega*t)`, `e^(a*t)*sin(omega*t)`, a = 0, ω = π (the images this page started from)
- **square wave (Fourier, 3 terms)**: the sum of three turning arrows at ω, 3ω, 5ω with lengths 1, 1/3, 1/5; its Im projection nears a square wave

## Files

| File | What it does |
| --- | --- |
| `src/routes/(app)/wave/+page.svelte` | the page: the three areas |
| `src/lib/components/WavePanel.svelte` | presets, time bar with play, the two formulas with their errors, a slider and a field per parameter |
| `src/lib/components/WaveScene.svelte` | the viewport: planes, axes, curve, projections, the moving point |
| `src/lib/components/WaveDescription.svelte`, `src/lib/waveDescriptions.ts` | the live formulas, the texts (data) |
| `src/lib/wave/expr.ts` | the expression parser, taken from imge's function plotter (`src/lib/plot/expr.ts`); the one change: the variable's name is an argument (`t` here) |
| `src/lib/wave/curve.ts` | both formulas compiled, the curve sampled and split where it is not defined, z at a time |
| `src/lib/wave/waves.ts` | the presets, `T_MAX`, the default parameter range |
| `src/lib/stores/wave.ts` | `WAVE` (formulas, parameters, preset), `WAVE_TIME`, the colours |

Tests: `src/lib/wave/wave.spec.ts` (the parser with t: parameters found, `f(t) =` skipped, x still the default variable, errors; every preset compiles and knows its parameters; the complex exponential stays on the unit circle for a = 0, a half turn at t = 1 with ω = π, |z| = e^(at) for a > 0; the square wave's sum at a quarter turn; sampling in one run, broken where undefined; the description renders without KaTeX errors).

## Next

- Euler: the arrow e^(iωt) and its parts on the unit circle, step by step
- Fourier: arrows added tip to tail (epicycles), the number of terms as a parameter, other waves (sawtooth, triangle)
- the curve drawn up to t only, while it plays
