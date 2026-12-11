<script lang="ts">
	// -----------------------------------------------------------------------------------------
	//   author          : Kutay Coskuner
	//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
	//   last update     : 2026-12-11
	//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
	//                     Check outputs before relying on them.
	// -----------------------------------------------------------------------------------------
	// 3D viewport of the wave page: z(t) = Re(t) + i Im(t) laid out along the time axis -- t to
	// the right (x), Im up (y), Re towards the viewer (z) -- and its three projections, each on a
	// plane of its own: Re against Im on the front plane (t left out: the circle or spiral the
	// point runs on), Im against t on the back wall, Re against t on the floor. The moving point
	// at time t (WAVE_TIME) with its arrow from the t axis, dashed lines down to its three
	// projections and a dot on each. The planes grow with the curve, so a spiral that widens stays
	// on them. Follows WAVE and WAVE_TIME ($lib/stores/wave) live; gizmo, keys and the
	// orthographic switch through a ViewController, as on the other pages.
	import { onMount } from 'svelte';
	import { get } from 'svelte/store';
	import * as THREE from 'three';
	import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
	import ViewGizmo from '$lib/components/ViewGizmo.svelte';
	import { ViewController } from '$lib/viewGizmo/viewController';
	import { applyThemeColors, clearGroup } from '$lib/three/sceneHelpers';
	import { textSprite } from '$lib/three/textSprite';
	import { theme } from '$lib/ColorTheme.svelte';
	import { WAVE, WAVE_COLORS, WAVE_TIME, paramValues, type WaveState } from '$lib/stores/wave';
	import { compileWave, sampleAt, sampleCurve, type Sample } from '$lib/wave/curve';
	import { T_MAX } from '$lib/wave/waves';

	const T_SCALE = 1.5; // world units per unit of t: t 0..4 spans 6
	const MIN_REACH = 1.5; // the planes reach at least this far from the t axis
	const MARGIN = 1.2; // ... and this much past the curve's widest point
	const GAP = 0.8; // the back wall and the floor stand this far past the planes' reach
	const FRAME = '#8a8a8a';

	let viewport: HTMLDivElement;
	let canvas: HTMLCanvasElement;
	let view = $state<ViewController | undefined>();

	/** A point of the curve in the world: t to the right, Im up, Re towards the viewer. */
	const world = (t: number, re: number, im: number) => new THREE.Vector3(t * T_SCALE, im, re);

	function line(points: THREE.Vector3[], color: string, opacity = 1): THREE.Line {
		return new THREE.Line(
			new THREE.BufferGeometry().setFromPoints(points),
			new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity })
		);
	}

	function dashed(a: THREE.Vector3, b: THREE.Vector3, color: string): THREE.Line {
		const l = new THREE.Line(
			new THREE.BufferGeometry().setFromPoints([a, b]),
			new THREE.LineDashedMaterial({
				color,
				dashSize: 0.08,
				gapSize: 0.06,
				transparent: true,
				opacity: 0.7
			})
		);
		l.computeLineDistances();
		return l;
	}

	function dot(p: THREE.Vector3, color: string, radius = 0.07): THREE.Mesh {
		const m = new THREE.Mesh(
			new THREE.SphereGeometry(radius, 16, 12),
			new THREE.MeshBasicMaterial({ color })
		);
		m.position.copy(p);
		return m;
	}

	/** A faint rectangle with grid lines every `step`, given by a corner and two edge vectors. */
	function frame(
		origin: THREE.Vector3,
		u: THREE.Vector3,
		v: THREE.Vector3,
		step: number
	): THREE.Group {
		const g = new THREE.Group();
		const at = (a: number, b: number) => origin.clone().addScaledVector(u, a).addScaledVector(v, b);
		g.add(line([at(0, 0), at(1, 0), at(1, 1), at(0, 1), at(0, 0)], FRAME, 0.55));
		const lines: THREE.Vector3[] = [];
		const [lu, lv] = [u.length(), v.length()];
		for (let s = step; s < lu - 1e-6; s += step) lines.push(at(s / lu, 0), at(s / lu, 1));
		for (let s = step; s < lv - 1e-6; s += step) lines.push(at(0, s / lv), at(1, s / lv));
		g.add(
			new THREE.LineSegments(
				new THREE.BufferGeometry().setFromPoints(lines),
				new THREE.LineBasicMaterial({ color: FRAME, transparent: true, opacity: 0.12 })
			)
		);
		return g;
	}

	onMount(() => {
		const width = () => Math.max(1, viewport.clientWidth);
		const height = () => Math.max(1, viewport.clientHeight);

		const scene = new THREE.Scene();
		const camera = new THREE.PerspectiveCamera(45, width() / height(), 0.1, 500);
		camera.position.set(-7, 6, 10);
		const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
		renderer.setPixelRatio(window.devicePixelRatio);
		renderer.setSize(width(), height());
		const controls = new OrbitControls(camera, renderer.domElement);
		controls.target.set((T_MAX * T_SCALE) / 2, 0, 0);
		controls.update();
		const views = new ViewController(camera, controls, { ortho: true });
		view = views;

		// rebuilt when the formulas or the parameters change: planes, axes, curve, projections
		const shape = new THREE.Group();
		// rebuilt when the time moves: the point, its arrow, its projections
		const marker = new THREE.Group();
		scene.add(shape, marker);

		let state: WaveState = get(WAVE);
		let time = get(WAVE_TIME);
		let reach = MIN_REACH; // how far the planes reach from the t axis

		function rebuild() {
			clearGroup(shape);
			const f = compileWave(state.re, state.im);
			if (!f.ok) return void (reach = MIN_REACH); // the panel shows the error
			const params = paramValues(state, f.params);
			const runs = sampleCurve(f, params, 0, T_MAX);
			const widest = Math.max(
				0,
				...runs.flat().map((s) => Math.max(Math.abs(s.re), Math.abs(s.im)))
			);
			reach = Math.max(MIN_REACH, Math.ceil(widest + MARGIN));
			const wall = -(reach + GAP); // the back wall (z) and the floor (y)
			const tEnd = T_MAX * T_SCALE;

			// the three planes: front (Re, Im) at t = 0, back wall (t, Im), floor (t, Re)
			shape.add(
				frame(
					new THREE.Vector3(0, -reach, -reach),
					new THREE.Vector3(0, 2 * reach, 0),
					new THREE.Vector3(0, 0, 2 * reach),
					1
				),
				frame(
					new THREE.Vector3(0, -reach, wall),
					new THREE.Vector3(tEnd, 0, 0),
					new THREE.Vector3(0, 2 * reach, 0),
					1
				),
				frame(
					new THREE.Vector3(0, wall, -reach),
					new THREE.Vector3(tEnd, 0, 0),
					new THREE.Vector3(0, 0, 2 * reach),
					1
				)
			);
			// the axes: t along the middle, Re and Im through t = 0; their names
			shape.add(
				line([new THREE.Vector3(0, 0, 0), new THREE.Vector3(tEnd + 0.6, 0, 0)], FRAME),
				line([new THREE.Vector3(0, -reach, 0), new THREE.Vector3(0, reach, 0)], FRAME, 0.7),
				line([new THREE.Vector3(0, 0, -reach), new THREE.Vector3(0, 0, reach)], FRAME, 0.7)
			);
			const label = (text: string, p: THREE.Vector3, color: string) => {
				const s = textSprite(text, color, 0.4);
				s.position.copy(p);
				shape.add(s);
			};
			label('t', new THREE.Vector3(tEnd + 0.9, 0, 0), FRAME);
			label('Im', new THREE.Vector3(0, reach + 0.4, 0), WAVE_COLORS.im);
			label('Re', new THREE.Vector3(0, 0, reach + 0.5), WAVE_COLORS.re);
			for (let k = 1; k <= T_MAX; k++)
				label(String(k), new THREE.Vector3(k * T_SCALE, -0.35, 0), FRAME);

			// the curve and its projections, one line per run (a break where it is not defined)
			for (const run of runs) {
				const pts = run.map((s) => world(s.t, s.re, s.im));
				shape.add(
					new THREE.Mesh(
						new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length, 0.03, 6),
						new THREE.MeshBasicMaterial({ color: WAVE_COLORS.curve })
					),
					line(
						run.map((s) => new THREE.Vector3(0, s.im, s.re)),
						WAVE_COLORS.plane
					),
					line(
						run.map((s) => new THREE.Vector3(s.t * T_SCALE, s.im, wall)),
						WAVE_COLORS.im
					),
					line(
						run.map((s) => new THREE.Vector3(s.t * T_SCALE, wall, s.re)),
						WAVE_COLORS.re
					)
				);
			}
			move();
		}

		function move() {
			clearGroup(marker);
			const f = compileWave(state.re, state.im);
			if (!f.ok) return;
			const s: Sample = sampleAt(f, paramValues(state, f.params), time);
			if (!Number.isFinite(s.re) || !Number.isFinite(s.im)) return;
			const wall = -(reach + GAP);
			const p = world(s.t, s.re, s.im);
			const onAxis = new THREE.Vector3(s.t * T_SCALE, 0, 0);
			const front = new THREE.Vector3(0, s.im, s.re);
			const back = new THREE.Vector3(s.t * T_SCALE, s.im, wall);
			const floor = new THREE.Vector3(s.t * T_SCALE, wall, s.re);
			marker.add(
				// the arrow from the t axis: z(t) itself, turning as t grows
				line([onAxis, p], WAVE_COLORS.point, 0.8),
				line([new THREE.Vector3(0, 0, 0), front], WAVE_COLORS.plane, 0.8),
				dot(p, WAVE_COLORS.point, 0.09),
				dot(front, WAVE_COLORS.plane),
				dot(back, WAVE_COLORS.im),
				dot(floor, WAVE_COLORS.re),
				dashed(p, front, WAVE_COLORS.plane),
				dashed(p, back, WAVE_COLORS.im),
				dashed(p, floor, WAVE_COLORS.re)
			);
		}

		const unsubscribers = [
			WAVE.subscribe((s) => ((state = s), rebuild())),
			WAVE_TIME.subscribe((t) => ((time = t), move())),
			theme.themeStore.subscribe(() => applyThemeColors(scene))
		];

		const resizeObserver = new ResizeObserver(() => {
			renderer.setSize(width(), height());
			views.resize(width(), height());
		});
		resizeObserver.observe(viewport);

		let frameId = 0;
		function animate() {
			frameId = requestAnimationFrame(animate);
			views.update();
			controls.update();
			renderer.render(scene, views.camera);
		}
		animate();

		return () => {
			cancelAnimationFrame(frameId);
			resizeObserver.disconnect();
			for (const unsubscribe of unsubscribers) unsubscribe();
			clearGroup(shape);
			clearGroup(marker);
			views.dispose();
			view = undefined;
			controls.dispose();
			renderer.dispose();
		};
	});
</script>

<div class="viewport" bind:this={viewport}>
	<canvas bind:this={canvas}></canvas>
	{#if view}<ViewGizmo controller={view} />{/if}
</div>

<style>
	.viewport {
		position: absolute;
		inset: 0;
		overflow: hidden;
	}
	canvas {
		display: block;
	}
</style>
