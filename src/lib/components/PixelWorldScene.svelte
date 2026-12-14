<script lang="ts">
	// -----------------------------------------------------------------------------------------
	//   author          : Kutay Coskuner
	//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
	//   last update     : 2026-12-13
	//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
	//                     Check outputs before relying on them.
	// -----------------------------------------------------------------------------------------
	// Pixel world page's scene, after t3ssel8r's 3d pixel art: a field of grass and a small ruin
	// under a sun, a moon and a lamp. Drawn small and scaled up, in four passes
	// ($lib/pixelworld/stages): the sun's view (for shadows), the surfaces, the light, the final
	// picture. This file builds the scene, sets the uniforms from the settings (WORLD) each
	// frame and runs the passes; what stands in the world is $lib/pixelworld/world, the light of
	// an hour $lib/pixelworld/sun, the look itself the shaders in $lib/shaders/pixelworld.
	// The camera is orthographic and moves in whole picture pixels (the rest is given back when
	// scaling up), so panning does not make the pixels crawl. It is moved
	// with W A S D and turned and zoomed in eased steps ($lib/viewGizmo/pseudoIsometric). Needs WebGL 2 with float targets.
	import { onMount } from 'svelte';
	import * as THREE from 'three';
	import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
	import { ViewController } from '$lib/viewGizmo/viewController';
	import { PseudoIsometricCamera } from '$lib/viewGizmo/pseudoIsometric';
	import ViewGizmo from '$lib/components/ViewGizmo.svelte';
	import { theme } from '$lib/ColorTheme.svelte';
	import { cssHexColor } from '$lib/three/sceneHelpers';
	import { liveShaders } from '$lib/pixel/liveShaders';
	import { WORLD, WORLD_BENCH } from '$lib/stores/pixelWorld';
	import { HOURS_PER_SECOND } from '$lib/pixelworld/settings';
	import { spriteTexture } from '$lib/pixelworld/sprites';
	import { skyLight } from '$lib/pixelworld/sun';
	import { easeSky, FLASH, flashAt, skyOf } from '$lib/pixelworld/weather';
	import {
		FIELD,
		fallingGeometry,
		grassGeometry,
		groundGeometry,
		lampGeometry,
		objectGeometries
	} from '$lib/pixelworld/world';
	import {
		finalMaterial,
		grassMaterial,
		groundMaterial,
		lightMaterial,
		objectMaterial,
		rainMaterial,
		shared,
		snowMaterial
	} from '$lib/materials/pixelworld.mat';

	const FOV = 20; // degrees: narrow, so switching to perspective changes little
	const START_EYE = new THREE.Vector3(24, 23, 24); // seen from a corner, 34 degrees down
	const START_TARGET = new THREE.Vector3(-0.3, 0.6, -0.3);
	const SUN_MAP = 2048; // pixels
	const SUN_REACH = 16; // units around the middle that get shadows
	const CASTS = 1; // layer of what throws a shadow
	const DROPS = 4000;
	const FLAKES = 4000;
	const LAMP = { radius: 2.6, height: 2.4, bob: 0.25, speed: 0.6 };

	let canvas: HTMLCanvasElement;
	let view = $state.raw<ViewController | undefined>(); // set in onMount, read by the gizmo

	onMount(() => {
		const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
		renderer.setPixelRatio(window.devicePixelRatio);
		renderer.setClearColor(0x000000, 0); // an empty pixel of the surface pass is all 0

		//				what is drawn
		//  ----------------------------------------------------------------------------------
		const scene = new THREE.Scene();
		const geometries: THREE.BufferGeometry[] = [];
		function add(geometry: THREE.BufferGeometry, material: THREE.Material) {
			const mesh = new THREE.Mesh(geometry, material);
			geometries.push(geometry);
			scene.add(mesh);
			return mesh;
		}
		add(groundGeometry(), groundMaterial);
		const stones = objectGeometries().map((geometry) => add(geometry, objectMaterial));
		for (const stone of stones) stone.layers.enable(CASTS);
		const lamp = add(lampGeometry(), groundMaterial);
		const grass = new THREE.Mesh<THREE.BufferGeometry>(undefined, grassMaterial);
		grass.frustumCulled = false; // its feet are only known to the shader
		scene.add(grass);
		let sprites: THREE.DataTexture | undefined;
		let drawn = ''; // the size and thickness the sprites are drawn at
		/** Draws the sprites for the zoom: their pixels are the picture's at every level. */
		function drawGrass(scale: number) {
			const { grass: size, blade } = $WORLD;
			const pixels = Math.max(8, 2 * Math.round(size / scale / 2)); // even, as in grass-vrtx
			if (drawn === `${pixels} ${blade}`) return;
			drawn = `${pixels} ${blade}`;
			sprites?.dispose();
			sprites = spriteTexture(pixels, blade);
			grassMaterial.uniforms.uSprites.value = sprites;
			grassMaterial.uniforms.uSpriteSize.value = pixels;
		}
		function plantGrass() {
			grass.geometry.dispose();
			grass.geometry = grassGeometry($WORLD.grass);
		}
		plantGrass();

		const rain = add(fallingGeometry(DROPS), rainMaterial);
		const snow = add(fallingGeometry(FLAKES), snowMaterial);
		rain.frustumCulled = snow.frustumCulled = false;

		//				the passes' targets
		//  ----------------------------------------------------------------------------------
		const nearest = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
		const surfaces = new THREE.WebGLRenderTarget(2, 2, {
			...nearest,
			type: THREE.FloatType,
			count: 3
		});
		const lit = new THREE.WebGLRenderTarget(2, 2, { ...nearest, depthBuffer: false });
		const sunMap = new THREE.WebGLRenderTarget(SUN_MAP, SUN_MAP, nearest);
		sunMap.depthTexture = new THREE.DepthTexture(SUN_MAP, SUN_MAP, THREE.UnsignedIntType);
		const textures: Record<string, { value: THREE.Texture | null }> = shared as never;
		[textures.uTexSurface.value, textures.uTexNormal.value, textures.uTexPosition.value] =
			surfaces.textures;
		textures.uTexSun.value = sunMap.depthTexture;
		finalMaterial.uniforms.uTexLight.value = lit.texture;

		const sunCamera = new THREE.OrthographicCamera(
			-SUN_REACH,
			SUN_REACH,
			SUN_REACH,
			-SUN_REACH,
			1,
			81
		);
		sunCamera.layers.set(CASTS);
		const sunMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
		// -1..1 to 0..1
		const toTexture = new THREE.Matrix4()
			.makeTranslation(0.5, 0.5, 0.5)
			.multiply(new THREE.Matrix4().makeScale(0.5, 0.5, 0.5));

		const fullScreen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lightMaterial);
		fullScreen.frustumCulled = false;
		const anyCamera = new THREE.Camera();
		function fullScreenPass(
			material: THREE.ShaderMaterial,
			target: THREE.WebGLRenderTarget | null
		) {
			fullScreen.material = material;
			renderer.setRenderTarget(target);
			renderer.render(fullScreen, anyCamera);
		}

		//				camera
		//  ----------------------------------------------------------------------------------
		const perspective = new THREE.PerspectiveCamera(FOV, 1, 1, 400);
		perspective.position.copy(START_EYE);
		const controls = new OrbitControls(perspective, renderer.domElement);
		controls.target.copy(START_TARGET);
		controls.screenSpacePanning = false; // a pan stays on the ground
		controls.enableRotate = false; // turned in steps, see below
		controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
		controls.touches.ONE = THREE.TOUCH.PAN;
		controls.update();
		const views = new ViewController(perspective, controls, { ortho: true });
		views.toggleOrtho();
		view = views;
		const rig = new PseudoIsometricCamera(views, canvas, FIELD / 2);

		// The picture: the window in picture pixels and a margin of one, since it is drawn up to
		// half a pixel aside. Both sizes are even, so the middle lies between two pixels.
		const picture = new THREE.Vector2(); // with the margin
		const inView = new THREE.Vector2(); // what the window shows of it; not a whole number
		let pixel = 0; // device pixels per picture pixel
		function layout() {
			const screen = renderer.getDrawingBufferSize(new THREE.Vector2());
			pixel = Math.max(1, Math.round($WORLD.pixel * window.devicePixelRatio));
			inView.copy(screen).divideScalar(pixel);
			picture.set(2 * Math.ceil(inView.x / 2) + 2, 2 * Math.ceil(inView.y / 2) + 2);
			surfaces.setSize(picture.x, picture.y);
			lit.setSize(picture.x, picture.y);
			finalMaterial.uniforms.uScreen.value.copy(screen);
			finalMaterial.uniforms.uPixel.value = pixel;
			shared.uPicture.value.copy(picture);
			// a tuft has the panel's size in picture pixels in the starting view
			const startHeight =
				2 * START_EYE.distanceTo(START_TARGET) * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
			grassMaterial.uniforms.uSpriteHeight.value = ($WORLD.grass * startHeight) / inView.y;
		}
		function resize() {
			renderer.setSize(window.innerWidth, window.innerHeight);
			views.resize(window.innerWidth, window.innerHeight);
			layout();
		}
		resize();
		window.addEventListener('resize', resize);

		/** The camera to draw with: the view's, over the margin too, and (orthographic) moved onto
		 *  a whole picture pixel; the rest goes to uShift. */
		const right = new THREE.Vector3();
		const up = new THREE.Vector3();
		const forward = new THREE.Vector3();
		function pictureCamera() {
			const camera = views.camera.clone();
			camera.setViewOffset(
				inView.x,
				inView.y,
				(inView.x - picture.x) / 2,
				(inView.y - picture.y) / 2,
				picture.x,
				picture.y
			);
			camera.updateMatrixWorld();
			camera.matrixWorld.extractBasis(right, up, forward);
			const shift = finalMaterial.uniforms.uShift.value as THREE.Vector2;
			shift.set(0, 0);
			if (camera instanceof THREE.OrthographicCamera) {
				const unit = (camera.top - camera.bottom) / camera.zoom / inView.y; // one picture pixel
				const x = camera.position.dot(right) / unit;
				const y = camera.position.dot(up) / unit;
				shift.set(x - Math.round(x), y - Math.round(y));
				camera.position
					.addScaledVector(right, -shift.x * unit)
					.addScaledVector(up, -shift.y * unit);
				camera.updateMatrixWorld();
			}
			finalMaterial.uniforms.uEye.value.copy(camera.position);
			finalMaterial.uniforms.uForward.value.copy(forward).negate();
			return camera;
		}

		//				light
		//  ----------------------------------------------------------------------------------
		function setSun(hour: number) {
			const sky = skyLight(hour);
			const u = lightMaterial.uniforms;
			u.uSunDirection.value.set(...sky.direction);
			u.uSunStrength.value = sky.strength;
			u.uAmbient.value = sky.ambient;
			u.uLitTint.value.setRGB(...sky.litTint, THREE.NoColorSpace);
			u.uShadeTint.value.setRGB(...sky.shadeTint, THREE.NoColorSpace);
			sunCamera.position.set(...sky.direction).multiplyScalar(40);
			sunCamera.lookAt(0, 0, 0);
			sunCamera.updateMatrixWorld();
			u.uSunMatrix.value
				.copy(toTexture)
				.multiply(sunCamera.projectionMatrix)
				.multiply(sunCamera.matrixWorldInverse);
		}

		//				weather
		//  ----------------------------------------------------------------------------------
		let air = skyOf($WORLD.weather, $WORLD.clouds, $WORLD.wind);
		const stillLight = window.matchMedia('(prefers-reduced-motion: reduce)'); // no lightning
		const pause = () => FLASH.pauseFrom + Math.random() * (FLASH.pauseTo - FLASH.pauseFrom);
		let sinceFlash = -2; // seconds; below 0: until the next one
		/** Eases the air towards the picked weather; after setSun, whose light it weakens. */
		function setWeather(dt: number) {
			air = easeSky(air, skyOf($WORLD.weather, $WORLD.clouds, $WORLD.wind), dt);
			const u = lightMaterial.uniforms;
			shared.uWind.value = air.wind;
			u.uClouds.value = air.clouds;
			u.uCloudTime.value += dt * (0.4 + 1.6 * air.wind);
			u.uSunStrength.value *= air.sun;
			u.uAmbient.value *= air.ambient;
			u.uWeatherTint.value.setRGB(...air.tint, THREE.NoColorSpace);
			u.uWet.value = air.wet;
			u.uSnowCover.value = air.cover < 0.01 ? 0 : air.cover;
			rainMaterial.uniforms.uAmount.value = air.rain < 0.005 ? 0 : air.rain;
			snowMaterial.uniforms.uAmount.value = air.snow < 0.005 ? 0 : air.snow;

			const storms = air.lightning > 0.5 && !stillLight.matches;
			if (storms) sinceFlash += dt;
			if (sinceFlash > FLASH.seconds) sinceFlash = -pause();
			u.uFlash.value = storms ? flashAt(sinceFlash) : 0;
		}

		// the lamp under the mouse: where its ray meets the lamp's height
		const pointer = new THREE.Vector2(0, 0);
		const ray = new THREE.Raycaster();
		const lampPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -LAMP.height);
		const onPointer = (event: PointerEvent) =>
			pointer.set(
				(event.clientX / window.innerWidth) * 2 - 1,
				1 - (event.clientY / window.innerHeight) * 2
			);
		canvas.addEventListener('pointermove', onPointer);

		function setLamp(time: number) {
			const { lamp: mode, lampStrength } = $WORLD;
			lamp.visible = mode !== 'off';
			lightMaterial.uniforms.uLampStrength.value = lamp.visible ? lampStrength : 0;
			if (mode === 'circle') {
				const angle = time * LAMP.speed;
				lamp.position.set(
					Math.cos(angle) * LAMP.radius,
					LAMP.height + Math.sin(time * 1.7) * LAMP.bob,
					Math.sin(angle) * LAMP.radius
				);
			} else if (mode === 'pointer') {
				ray.setFromCamera(pointer, views.camera);
				ray.ray.intersectPlane(lampPlane, lamp.position); // no hit: it stays where it is
			}
			lightMaterial.uniforms.uLampPosition.value.copy(lamp.position);
		}

		//				panel, theme
		//  ----------------------------------------------------------------------------------
		const live = liveShaders(renderer, WORLD_BENCH);
		const unsubscribeStage = WORLD_BENCH.stage.subscribe(
			(stage) => (finalMaterial.uniforms.uStage.value = stage)
		);
		const unsubscribeTheme = theme.themeStore.subscribe(() =>
			finalMaterial.uniforms.uBackground.value.setStyle(cssHexColor('--bg'), THREE.NoColorSpace)
		);
		let { pixel: pixelSetting, grass: grassSetting } = $WORLD;

		//				frame
		//  ----------------------------------------------------------------------------------
		const clock = new THREE.Clock();
		let frame = 0; // requestAnimationFrame id, cancelled on unmount
		function animate() {
			frame = requestAnimationFrame(animate);
			const dt = Math.min(clock.getDelta(), 0.1); // a hidden tab does not skip ahead
			const time = (shared.uTime.value += dt);
			if ($WORLD.dayRuns)
				WORLD.update((w) => ({ ...w, hour: (w.hour + dt * HOURS_PER_SECOND) % 24 }));
			const replant = $WORLD.grass !== grassSetting;
			if (replant) plantGrass();
			if (replant || $WORLD.pixel !== pixelSetting) layout();
			({ pixel: pixelSetting, grass: grassSetting } = $WORLD);
			views.update();
			rig.update(dt);
			controls.update();
			drawGrass(rig.scale);

			setSun($WORLD.hour);
			setLamp(time);
			for (const stone of stones) stone.visible = $WORLD.show.stones; // and its shadow
			grassMaterial.uniforms.uFlowers.value = $WORLD.show.flowers;
			grassMaterial.uniforms.uQuads.value = $WORLD.show.quads;
			setWeather(dt);
			const camera = pictureCamera();

			// 1 sun
			scene.overrideMaterial = sunMaterial;
			renderer.setRenderTarget(sunMap);
			renderer.render(scene, sunCamera);
			scene.overrideMaterial = null;
			// 2 surfaces
			renderer.setRenderTarget(surfaces);
			renderer.render(scene, camera);
			// 3 light, 4 final
			fullScreenPass(lightMaterial, lit);
			fullScreenPass(finalMaterial, null);
			live.settle();
		}
		animate();

		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener('resize', resize);
			canvas.removeEventListener('pointermove', onPointer);
			unsubscribeStage();
			unsubscribeTheme();
			live.dispose();
			rig.dispose();
			views.dispose();
			view = undefined;
			controls.dispose();
			for (const geometry of [...geometries, grass.geometry, fullScreen.geometry])
				geometry.dispose();
			for (const target of [surfaces, lit, sunMap]) target.dispose();
			sunMaterial.dispose();
			sprites?.dispose();
			renderer.dispose();
		};
	});
</script>

<!-- positioned box so the gizmo sits in the canvas' bottom-right corner -->
<div style="position: relative;">
	<canvas bind:this={canvas} style="display: block;"></canvas>
	{#if view}<ViewGizmo controller={view} />{/if}
</div>
