// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-11
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// Texts of the wave page's description, rendered by DescriptionSections.svelte (shape in
// $lib/description). { formula } blocks are computed live by WaveDescription.svelte from the
// formulas, the parameters and the time t.
import type { Section } from '$lib/description';

export const WAVE_SECTIONS: Section[] = [
	{
		title: 'A turning arrow',
		blocks: [
			{
				text: 'A complex number $z = \\mathrm{Re} + i\\,\\mathrm{Im}$ is a point of a plane, or the arrow to it. Let it move with time $t$ and lay the moments side by side along a time axis: the point draws a curve through space -- a spiral around the $t$ axis when the arrow turns.'
			},
			{
				text: "Euler's formula says how it turns: $e^{i\\omega t}$ is the arrow of length 1 at the angle $\\omega t$, and $e^{at}$ stretches it as time goes on:"
			},
			{ formula: 'euler' }
		]
	},
	{
		title: 'Notation',
		blocks: [
			{ text: '$t$ -- time: the axis to the right; the bar sets it.' },
			{
				text: '$i$ -- the imaginary unit, the number with $i^2 = -1$. Multiplying by $i$ turns an arrow a quarter turn (90°) to the left.'
			},
			{
				text: '$z = \\mathrm{Re}\\,z + i\\,\\mathrm{Im}\\,z$ -- a complex number: a point of the complex plane, $\\mathrm{Re}\\,z$ (the real part) its coordinate along the real axis, $\\mathrm{Im}\\,z$ (the imaginary part) along the imaginary axis. $z(t)$ is the point at time $t$.'
			},
			{
				text: '$|z| = \\sqrt{(\\mathrm{Re}\\,z)^2 + (\\mathrm{Im}\\,z)^2}$ -- the length of the arrow from 0 to $z$.'
			},
			{
				text: "$e \\approx 2.718$ -- Euler's number; $e^{x}$ is the exponential function. With an imaginary power, $e^{i\\theta} = \\cos\\theta + i\\sin\\theta$ is the arrow of length 1 at the angle $\\theta$ (Euler's formula)."
			},
			{
				text: '$\\omega$ (omega) -- the angular speed: how many radians the arrow turns per unit of time, so its angle at time $t$ is $\\theta = \\omega t$. One turn ($2\\pi$ radians, a full circle; $\\pi$ is half of one) takes $2\\pi / \\omega$.'
			},
			{
				text: "$a$ -- the growth rate: $e^{at}$ is the arrow's length at time $t$; it grows for $a > 0$, shrinks for $a < 0$, stays 1 for $a = 0$."
			},
			{
				text: '$\\cos$, $\\sin$ -- the two parts of an arrow of length 1 at an angle: $\\cos$ along the real axis, $\\sin$ along the imaginary axis.'
			}
		]
	},
	{
		title: 'Three projections',
		blocks: [
			{
				text: 'Projecting the curve onto three planes, each leaving one of the three coordinates $t$, $\\mathrm{Re}$, $\\mathrm{Im}$ out, gives three projections:'
			},
			{ formula: 'projections' },
			{
				text: 'On the front plane time is gone: only the circle (or spiral) the point runs on. On the floor and the back wall one part of $z$ stays, against time: a cosine and a sine -- the same turning, seen from the side.'
			}
		]
	},
	{
		title: 'Now',
		blocks: [
			{ text: 'The moving point and its projections at the time on the bar:' },
			{ formula: 'now' }
		]
	},
	{
		title: 'The parameters',
		blocks: [
			{ formula: 'params' },
			{
				text: '$\\omega$ is how fast the arrow turns: one turn takes $2\\pi / \\omega$. $a$ stretches it: $a = 0$ keeps it on a circle (a helix along $t$), $a > 0$ spirals out, $a < 0$ spirals in -- a wave that dies down.'
			}
		]
	},
	{
		title: 'Your own',
		blocks: [
			{
				text: 'Type any $\\mathrm{Re}(t)$ and $\\mathrm{Im}(t)$ in the panel, as in the function plotter: numbers, $t$, $+ - * / \\hat{}$, sin cos exp ln sqrt abs and more, pi, e. Every other name becomes a parameter with a slider. Write a*t, not at: a name is a whole word.'
			}
		]
	},
	{
		title: 'Next: Fourier',
		blocks: [
			{
				text: 'Turning arrows can be added: put one at the tip of the other. Arrows turning at whole multiples of one speed add up to any repeating wave -- that is the Fourier series. The square wave preset is a first look: three arrows, at $\\omega$, $3\\omega$ and $5\\omega$, each a third and a fifth as long.'
			}
		]
	}
];
