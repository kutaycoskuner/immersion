<script lang="ts">
	// -----------------------------------------------------------------------------------------
	//   author          : Kutay Coskuner
	//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
	//   last update     : 2026-12-11
	//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
	//                     Check outputs before relying on them.
	// -----------------------------------------------------------------------------------------
	// Pixel shader page's scene: grass, a lit ground and two objects, rendered in passes at
	// pixel resolution -- 1 the objects' normals, 2 the objects' depth, 3 the scene's colour
	// and depth -- and 4 a final pass (pp-frag.glsl) that draws outlines from them and scales up
	// to the screen. Its panel (PixelShaderPanel.svelte) picks the stage the final pass shows
	// (PIXEL_STAGE: one of the textures, or the outlines alone) and edits the fragment shaders
	// live (SHADER_SOURCES): a new source is applied at once; a shader that does not compile
	// is reported (SHADER_ERRORS, lines counted in the source as typed) and its last working
	// source is put back, so the picture never breaks. Stages and editable shaders:
	// $lib/pixel/stages.
	import { onMount, onDestroy } from 'svelte';
	import { EDITABLE_SHADERS } from '$lib/pixel/stages';
	import { PIXEL_STAGE, SHADER_ERRORS, SHADER_SOURCES } from '$lib/stores/pixelShader';
	import { base } from '$app/paths';
	import { browser } from '$app/environment';
	import * as THREE from 'three';
	import { InstancedMesh, Object3D } from 'three';
	import { fadingGridLines, fadingXAxis, fadingYAxis } from '$lib/materials/gridLines.mat';
	import { groundMaterial } from '$lib/materials/ground.mat.ts';
	import { instancedMaterial } from '$lib/materials/instanceQuad.mat.ts';
	import { PixelMaterial } from '$lib/materials/pixel.mat.ts';
	import { PostProcessMaterial } from '$lib/materials/pp.mat';
	import { normalMaterial } from '$lib/materials/normal.mat.ts';
	import { ViewController } from '$lib/viewGizmo/viewController';
	import ViewGizmo from '$lib/components/ViewGizmo.svelte';
	import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
	import { modelStore } from '../../store/model_store';
	import { theme } from '$lib/ColorTheme.svelte';
	import { cssHexColor } from '$lib/three/sceneHelpers';
	import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

	let canvas: HTMLCanvasElement;
	let view: ViewController | undefined; // set in onMount, read by the gizmo
	let scene: THREE.Scene;
	let camera: THREE.PerspectiveCamera;
	let renderer: THREE.WebGLRenderer;
	let keyStates: { [key: string]: boolean } = {};
	let model: THREE.Object3D | null = null;

	// todo: remove sometime
	const isProd = import.meta.env.MODE === 'production';
	console.log('Running in production?', isProd);

	const loader = new GLTFLoader();
	const originalMaterials: Map<THREE.Object3D, THREE.Material | THREE.Material[]> = new Map();

	let currentTheme: string;
	const unsubscribeTheme = theme.themeStore.subscribe((value) => {
		currentTheme = value;
	});

	// Reactive statement to call the function whenever `currentTheme` changes
	$: if (typeof window !== 'undefined' && currentTheme) {
		updateSceneBackground();
	}

	function showModel(value: THREE.Object3D | null) {
		if (model) {
			scene.remove(model); // Remove the previous model if it exists
		}
		model = value; // Update the local model reference
		if (model) {
			scene.add(model); // Add the new model to the scene

			// Optionally, adjust the camera to focus on the model
			const box = new THREE.Box3().setFromObject(model);
			const center = box.getCenter(new THREE.Vector3());
			const size = box.getSize(new THREE.Vector3());
			const maxDim = Math.max(size.x, size.y, size.z);
			const fov = camera.fov * (Math.PI / 180);

			let cameraZ = Math.abs((maxDim / 2) * Math.tan(fov / 2));
			cameraZ *= 1.5; // Adjust for a better view

			camera.position.set(center.x, center.y, center.z + cameraZ);
			camera.lookAt(center.x, center.y, center.z);
		}
	}

	/** Scene background = the page background, as on every other page (sceneHelpers'
	 *  applyThemeColors); called again when the theme changes. */
	function updateSceneBackground() {
		if (!scene) return;
		scene.background = new THREE.Color(cssHexColor('--bg'));
		// the post pass paints it where nothing is drawn, unconverted (its target is linear)
		PostProcessMaterial.uniforms.uBackground.value.setStyle(
			cssHexColor('--bg'),
			THREE.NoColorSpace
		);
		updateGridColor(currentTheme);
	}

	// function getCSSVariable(variableName: string): string {
	// 	if (!browser) return '';
	// 	return getComputedStyle(document.documentElement).getPropertyValue(variableName).trim();
	// }

	function getCSSVariable(variableName: string): string {
		if (!browser) return '';
		return getComputedStyle(document.documentElement).getPropertyValue(variableName).trim();
	}

	function adaptCSSColor(color: string): string {
		// Check if the color is empty or invalid
		if (!color || typeof color !== 'string') {
			console.warn(`Invalid color input: "${color}". Defaulting to white.`);
			return '#ffffff';
		}

		// Handle 8-character hex colors (e.g., #f6f6f6ff)
		if (color.startsWith('#') && color.length === 9) {
			// Remove the alpha channel and return the 6-character hex
			return color.substring(0, 7);
		}

		// Validate and return valid 6-character hex colors
		if (color.startsWith('#') && color.length === 7) {
			return color;
		}

		// Default to white if invalid color
		console.warn(`Invalid color input: "${color}". Defaulting to white.`);
		return '#ffffff';
	}

	function updateGridColor(theme: string) {
		const gridColor = adaptCSSColor(getCSSVariable('--col'));
		fadingGridLines.uniforms.uColor.value.set(gridColor);
	}

	function getSimpleLine(
		half_size: number,
		offset: number,
		axis: string,
		material: THREE.Material
	) {
		let points;
		if (axis == 'z')
			points = [new THREE.Vector3(-half_size, 0, 0), new THREE.Vector3(half_size, 0, 0)];
		else points = [new THREE.Vector3(0, 0, -half_size), new THREE.Vector3(0, 0, half_size)];

		const geometry = new THREE.BufferGeometry().setFromPoints(points);
		const line = new THREE.Line(geometry, material);
		if (axis == 'z') line.position.z = offset;
		else line.position.x = offset;

		return line;
	}

	// function resize() {
	// 	const w = window.innerWidth;
	// 	const h = window.innerHeight;

	// 	renderer.setSize(w, h);

	// 	pixelRenderTarget.setSize(Math.floor(w / pixelScale), Math.floor(h / pixelScale));

	// 	pixelMaterial.uniforms.uResolution.value.set(w, h);
	// }

	onMount(() => {
		// Set up the scene
		// -------------------------------------------------------------------------------
		scene = new THREE.Scene();
		const clock = new THREE.Clock();

		// scene.background = new THREE.Color(0xffffff);

		// the page background, as on the other pages
		updateSceneBackground();

		const pixelScale = 2.0;
		const pixelW = Math.floor(window.innerWidth / pixelScale);
		const pixelH = Math.floor(window.innerHeight / pixelScale);

		// rendertarget
		const fullscreenPassScene = new THREE.Scene();
		const fullscreenPassCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
		const fullscreenPass = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), PostProcessMaterial);
		fullscreenPassScene.add(fullscreenPass);

		// scene depth render target
		const sceneDepthRT = new THREE.WebGLRenderTarget(pixelW, pixelH);
		sceneDepthRT.texture.minFilter = THREE.NearestFilter;
		sceneDepthRT.texture.magFilter = THREE.NearestFilter;

		sceneDepthRT.depthTexture = new THREE.DepthTexture(pixelW, pixelH);
		sceneDepthRT.depthTexture.type = THREE.UnsignedShortType;
		sceneDepthRT.depthBuffer = true;

		const objectDepthRT = new THREE.WebGLRenderTarget(pixelW, pixelH);
		objectDepthRT.texture.minFilter = THREE.NearestFilter;
		objectDepthRT.texture.magFilter = THREE.NearestFilter;

		objectDepthRT.depthTexture = new THREE.DepthTexture(pixelW, pixelH);
		objectDepthRT.depthTexture.type = THREE.UnsignedShortType;
		objectDepthRT.depthBuffer = true;

		const objectNormalsRT = new THREE.WebGLRenderTarget(pixelW, pixelH);
		objectNormalsRT.texture.minFilter = THREE.NearestFilter;
		objectNormalsRT.texture.magFilter = THREE.NearestFilter;
		objectNormalsRT.texture.format = THREE.RGBAFormat;
		objectNormalsRT.texture.type = THREE.FloatType;

		// const pixelizationRT = new THREE.WebGLRenderTarget(
		// 	Math.floor(window.innerWidth / pixelScale),
		// 	Math.floor(window.innerHeight / pixelScale),
		// 	{
		// 		minFilter: THREE.NearestFilter,
		// 		magFilter: THREE.NearestFilter,
		// 		format: THREE.RGBAFormat,
		// 		depthBuffer: false
		// 	}
		// );

		// Set up the camera
		// -------------------------------------------------------------------------------
		camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100);

		// After creating renderTarget and fullscreenPass
		PostProcessMaterial.uniforms.uTexColor.value = sceneDepthRT.texture;
		PostProcessMaterial.uniforms.uTexScrDepth.value = sceneDepthRT.depthTexture;
		PostProcessMaterial.uniforms.uTexObjDepth.value = objectDepthRT.depthTexture;
		// optional if you want color
		PostProcessMaterial.uniforms.uCameraNear.value = camera.near;
		PostProcessMaterial.uniforms.uCameraFar.value = camera.far;

		PostProcessMaterial.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
		PostProcessMaterial.uniforms.uOutlineThickness.value = 0.6;
		PostProcessMaterial.uniforms.uOutlineStrength.value = 0.5;

		// Set up the renderer
		// -------------------------------------------------------------------------------
		renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
		renderer.setSize(window.innerWidth, window.innerHeight);

		// viewport gizmo or navigation gizmo
		const controls = new OrbitControls(camera, renderer.domElement);

		// camera.position.set(-7.3, 5, 6.9);
		// camera.position.set(0.0, 10.0, 9.0);
		camera.position.set(0.0, 8.0, 16.0);
		// camera.up.set(0, 0, 1);
		camera.lookAt(0, 2.0, 0);

		// Handle window resize
		const resize = () => {
			renderer.setSize(window.innerWidth, window.innerHeight);
			camera.aspect = window.innerWidth / window.innerHeight;
			camera.updateProjectionMatrix();
		};
		window.addEventListener('resize', resize);

		// Add scene nodes
		// -------------------------------------------------------------------------------

		for (let i = -10; i < 10; i++) {
			if (i != 0) {
				scene.add(getSimpleLine(10, i, 'x', fadingGridLines));
				scene.add(getSimpleLine(10, i, 'z', fadingGridLines));
			}
		}

		scene.add(getSimpleLine(10, 0, 'z', fadingXAxis));
		scene.add(getSimpleLine(10, 0, 'x', fadingYAxis));

		const material = new THREE.MeshStandardMaterial({
			color: 0x888888,
			roughness: 0.5,
			metalness: 0
		});

		// -------------------------------------------------------------------------------
		// test start
		// -------------------------------------------------------------------------------

		const loader = new THREE.TextureLoader();
		const tex_instancedQuad = loader.load(`${base}/textures/grassblades02-alpha-128.png`);
		const tex_ground = loader.load(`${base}/textures/heightmap03-1k.png`);
		tex_instancedQuad.anisotropy = renderer.capabilities.getMaxAnisotropy();
		// const tex_ground = loader.load('/textures/test01-4color-128.png');
		instancedMaterial.uniforms.uMap.value = tex_instancedQuad;
		instancedMaterial.uniforms.uGroundTex.value = tex_ground;
		groundMaterial.uniforms.uMap.value = tex_ground;

		// step 0: add point light
		// point light
		const pointLight = new THREE.PointLight(0xffffff, 2, 30);
		pointLight.position.set(3, 3, 0);
		pointLight.intensity = 12;
		scene.add(pointLight);

		// Add ambient and directional lights for better visibility of models
		const ambientLight = new THREE.AmbientLight(0xffffff, 0.1);
		scene.add(ambientLight);

		// optional visual helper
		const lightSphere = new THREE.Mesh(
			new THREE.SphereGeometry(0.1, 8, 8),
			new THREE.MeshBasicMaterial({ color: 0xffffff })
		);
		pointLight.add(lightSphere);

		// step 1: create ground
		const groundGeometry = new THREE.PlaneGeometry(20, 20, 1, 1);
		const ground = new THREE.Mesh(groundGeometry, groundMaterial);
		ground.rotation.x = -Math.PI / 2;
		ground.position.y = 0;
		ground.layers.set(0);
		scene.add(ground);

		// step 2: create the instance quad
		const quadSize = 0.6;
		const quadGeometry = new THREE.PlaneGeometry(quadSize, quadSize);

		// step 3: generate points on ground to spawn quads
		const groundSize: number = 20.0;
		// instancedMaterial.uniforms.uGroundHalfSize.value = groundSize / 2.0;
		const quadCount = 2800; // adjust how many small quads you want
		const instancePositions: THREE.Vector3[] = [];

		for (let i = 0; i < quadCount; i++) {
			const x = (Math.random() - 0.5) * groundSize; // -10 .. 10
			const z = (Math.random() - 0.5) * groundSize;
			// slightly above ground
			instancePositions.push(new THREE.Vector3(x, quadSize / 6.0, z));
			// instancePositions.push(new THREE.Vector3(x, 0.0, z));
		}
		// debug: print first 10 positions
		// console.log('Random frame positions (first 10):');
		// framePositions.slice(0, 10).forEach((p, idx) => {
		// 	console.log(`Frame ${idx}: x=${p.x.toFixed(2)}, y=${p.y.toFixed(2)}, z=${p.z.toFixed(2)}`);
		// });

		// step 4: instance mesh
		const instancedMesh = new InstancedMesh(quadGeometry, instancedMaterial, quadCount);
		const offsets: number[] = [];
		instancePositions.forEach((pos, i) => {
			offsets.push(pos.x, pos.y, pos.z);
		});
		instancedMesh.geometry.setAttribute(
			'instancePos',
			new THREE.InstancedBufferAttribute(new Float32Array(offsets), 3)
		);
		// if you modify the array later, mark it as needing update
		(
			instancedMesh.geometry.getAttribute('instancePos') as THREE.InstancedBufferAttribute
		).needsUpdate = true;

		instancedMesh.layers.set(0);
		scene.add(instancedMesh);

		// step 5: more objects
		const centerObjects = new THREE.Group();
		scene.add(centerObjects);

		const primitiveMaterial = new THREE.MeshStandardMaterial({
			color: 0xaaaaaa,
			roughness: 0.4,
			metalness: 0.1
		});

		// cube
		const cube = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), PixelMaterial);
		cube.position.set(-2, 0.5, 0);
		cube.rotateY(64);
		centerObjects.add(cube);

		// cylinder
		const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.5, 32), PixelMaterial);
		cylinder.position.set(0, 0.75, -2);
		centerObjects.add(cylinder);

		// box
		// const box = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 0.6), primitiveMaterial);
		// box.position.set(2, 1, 0);
		// centerObjects.add(box);

		// dodecahedron
		// const dodecahedron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8), primitiveMaterial);
		// dodecahedron.position.set(0, 0.8, 2);
		// centerObjects.add(dodecahedron);

		centerObjects.traverse((obj) => {
			obj.layers.set(1);
		});

		// -------------------------------------------------------------------------------
		// test end
		// -------------------------------------------------------------------------------

		// const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
		// directionalLight.position.set(10, 10, 10);
		// scene.add(directionalLight);

		// add controls
		// -------------------------------------------------------------------------------
		const movementSpeed = 0.1;
		const rotationSpeed = 0.02;

		function updateCamera() {
			if (keyStates['w']) {
				// Move forward
				camera.position.add(
					camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(movementSpeed)
				);
			}
			if (keyStates['s']) {
				// Move backward
				camera.position.add(
					camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(-movementSpeed)
				);
			}
			if (keyStates['a']) {
				// Strafe left
				const left = new THREE.Vector3(-1, 0, 0);
				left.applyQuaternion(camera.quaternion);
				camera.position.add(left.multiplyScalar(movementSpeed));
			}
			if (keyStates['d']) {
				// Strafe right
				const right = new THREE.Vector3(1, 0, 0);
				right.applyQuaternion(camera.quaternion);
				camera.position.add(right.multiplyScalar(movementSpeed));
			}
		}

		// Track key states
		// keys typed into a text field (the shader editor) do not move the camera
		const typing = (event: KeyboardEvent) =>
			!!(event.target as HTMLElement | null)?.closest?.(
				'input, textarea, select, [contenteditable="true"]'
			);
		const onKeyDown = (event: KeyboardEvent) => {
			if (!typing(event)) keyStates[event.key.toLowerCase()] = true;
		};
		const onKeyUp = (event: KeyboardEvent) => (keyStates[event.key.toLowerCase()] = false);
		window.addEventListener('keydown', onKeyDown);
		window.addEventListener('keyup', onKeyUp);

		// the panel: the stage the final pass shows, and the shaders edited live
		// -------------------------------------------------------------------------------
		// three.js checks a shader when it is first drawn, so a new source is "pending" until
		// it has been drawn twice without an error; an error puts the last working source back
		const working: Record<string, string> = Object.fromEntries(
			EDITABLE_SHADERS.map((s) => [s.id, s.material.fragmentShader])
		);
		const pending = new Map<string, { source: string; frames: number }>();
		const setError = (id: string, error: string | null) =>
			SHADER_ERRORS.update((e) => ({ ...e, [id]: error }));

		renderer.debug.onShaderError = (gl, program, _vertex, fragment) => {
			const full = gl.getShaderSource(fragment) ?? '';
			// the pending shader whose source this is (three may rewrite a source a little: with
			// a single one pending, it is that one)
			const candidates = EDITABLE_SHADERS.filter((s) => pending.has(s.id));
			const shader =
				candidates.find((s) => full.includes(pending.get(s.id)!.source)) ??
				(candidates.length === 1 ? candidates[0] : undefined);
			const log = (
				gl.getShaderInfoLog(fragment) ||
				gl.getProgramInfoLog(program) ||
				'did not compile'
			).trim();
			if (!shader) return void console.error(log);
			// three puts its own lines before the source: count from the source as typed
			const offset = full.split('\n').length - pending.get(shader.id)!.source.split('\n').length;
			const message = log.replace(
				/(\d+):(\d+):/g,
				(_, file, line) => `line ${Number(line) - offset}:`
			);
			pending.delete(shader.id);
			shader.material.fragmentShader = working[shader.id];
			shader.material.needsUpdate = true;
			setError(shader.id, message);
		};

		function applySources(sources: Record<string, string>) {
			for (const shader of EDITABLE_SHADERS) {
				const source = sources[shader.id];
				if (source === undefined || source === shader.material.fragmentShader) continue;
				shader.material.fragmentShader = source;
				shader.material.needsUpdate = true;
				pending.set(shader.id, { source, frames: 0 });
			}
		}

		/** After a frame: a pending source drawn twice without an error is the working one. */
		function settlePending() {
			for (const [id, p] of pending) {
				if (++p.frames < 2) continue;
				working[id] = p.source;
				pending.delete(id);
				setError(id, null);
			}
		}

		const unsubscribeStage = PIXEL_STAGE.subscribe(
			(stage) => (PostProcessMaterial.uniforms.uStage.value = stage)
		);
		const unsubscribeSources = SHADER_SOURCES.subscribe(applySources);

		// the gizmo's views, drag orbit and keys; made after the start position is set,
		// which becomes its reset view
		const views = new ViewController(camera, controls);
		view = views;

		let frame = 0; // requestAnimationFrame id, cancelled on unmount
		// Animation loop
		function animate() {
			const time = clock.getElapsedTime();
			frame = requestAnimationFrame(animate);

			groundMaterial.uniforms.uPointLightPos.value.copy(pointLight.position);
			groundMaterial.uniforms.uPointLightColor.value.copy(pointLight.color);

			instancedMaterial.uniforms.uPointLightPos.value.copy(pointLight.position);
			instancedMaterial.uniforms.uPointLightColor.value.copy(pointLight.color);
			// groundMaterial.uniforms.uAmbient.value.copy(ambientLight.color);
			instancedMaterial.uniforms.uTime.value = clock.getElapsedTime();

			PixelMaterial.uniforms.uPointLightPos.value.copy(pointLight.position);
			PixelMaterial.uniforms.uPointLightColor.value.copy(pointLight.color);
			// PixelMaterial.uniforms.uAmbient.value.copy(ambientLight.color);
			PixelMaterial.uniforms.uTime.value = clock.getElapsedTime();

			// rotate point light
			const radius = 3;
			pointLight.position.x = Math.cos(time) * radius;
			pointLight.position.z = Math.sin(time) * radius;
			pointLight.position.y = 3 + Math.sin(time * 1.0);

			// ---------------------------------------------------------------------------

			// PASS 1 — object normals (pixel res)
			scene.overrideMaterial = normalMaterial;
			camera.layers.disableAll();
			camera.layers.enable(1);

			renderer.setRenderTarget(objectNormalsRT);
			renderer.setViewport(0, 0, pixelW, pixelH);
			renderer.clear();
			renderer.render(scene, camera);

			// PASS 2 — object depth (pixel res)
			renderer.setRenderTarget(objectDepthRT);
			renderer.clear();
			renderer.render(scene, camera);

			// PASS 3 — scene color + depth (pixel res)
			scene.overrideMaterial = null;
			camera.layers.enableAll();

			renderer.setRenderTarget(sceneDepthRT);
			renderer.clear();
			renderer.render(scene, camera);

			// PASS 4 — outline + upscale to screen
			PostProcessMaterial.uniforms.uTexNormal.value = objectNormalsRT.texture;
			PostProcessMaterial.uniforms.uTexObjDepth.value = objectDepthRT.depthTexture;
			PostProcessMaterial.uniforms.uTexColor.value = sceneDepthRT.texture;
			PostProcessMaterial.uniforms.uTexScrDepth.value = sceneDepthRT.depthTexture;

			fullscreenPass.material = PostProcessMaterial;

			renderer.setRenderTarget(null);
			renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
			renderer.render(fullscreenPassScene, fullscreenPassCamera);
			settlePending();

			// update controls + helpers
			// ---------------------------------------------------------------------------
			views.update();
			controls.update();
			updateCamera(); // Update camera movement
		}
		animate();

		// subscribed here, after the scene and camera exist: a model already in the store
		// (loaded on another page) would otherwise be added to a scene that is not built yet
		const unsubscribeModel = modelStore.subscribe(showModel);

		// leaving the page stops the loop, the listeners and the subscriptions
		return () => {
			cancelAnimationFrame(frame);
			views.dispose();
			view = undefined;
			window.removeEventListener('resize', resize);
			window.removeEventListener('keydown', onKeyDown);
			window.removeEventListener('keyup', onKeyUp);
			unsubscribeModel();
			unsubscribeTheme();
			unsubscribeStage();
			unsubscribeSources();
			// the materials outlive the page: leave them with the sources that work
			for (const shader of EDITABLE_SHADERS)
				if (shader.material.fragmentShader !== working[shader.id]) {
					shader.material.fragmentShader = working[shader.id];
					shader.material.needsUpdate = true;
				}
			if (model) scene.remove(model); // the model belongs to the store, not to this scene
			renderer.dispose();
		};
	});

	onDestroy(() => {});
</script>

<!-- positioned box so the gizmo sits in the canvas' bottom-right corner -->
<div style="position: relative;">
	<canvas bind:this={canvas} style="display: block; margin: 0; padding: 0; overflow: hidden;"
	></canvas>
	{#if view}<ViewGizmo controller={view} />{/if}
</div>
