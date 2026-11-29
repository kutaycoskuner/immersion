// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-11-28
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The parts of the spaces page's NDC -> screen viewport (TransformScene.svelte) that are
// about the screen: the pixel grid, the pixel the point falls in, and the labels. All are
// built in NDC -- on the cube's near face z = -1, cut into width x height cells -- and drawn
// under the stage matrix M(t), so at t = 0 they lie on the NDC cube and at t = 1 the grid is
// the screen's pixels from (0, 0) to (width, height), the near face at depth 0.
import * as THREE from 'three';
import { applyPoint, type Mat4 } from '$lib/transformMath';
import type { Vec3 } from '$lib/vectorMath';
import { textSprite } from '$lib/three/textSprite';

const NEAR_Z = -1; // NDC's near face, depth 0 on the screen
const GRID_OPACITY = 0.45;
const PIXEL_OPACITY = 0.55;

/** The point p in NDC under m, as a three.js vector. */
function drawn(m: Mat4, x: number, y: number, z = NEAR_Z): THREE.Vector3 {
	const [a, b, c] = applyPoint(m, [x, y, z, 1]);
	return new THREE.Vector3(a, b, c);
}

/** NDC x (or y) of the pixel border k of n: -1 at 0, +1 at n. */
const border = (k: number, n: number) => -1 + (2 * k) / n;

/** The screen's pixel grid: width x height cells on the near face, under m. */
export function pixelGrid(size: Vec3, m: Mat4, color: string): THREE.LineSegments {
	const [w, h] = [size.x, size.y];
	const points: THREE.Vector3[] = [];
	for (let i = 0; i <= w; i++) points.push(drawn(m, border(i, w), -1), drawn(m, border(i, w), 1));
	for (let j = 0; j <= h; j++) points.push(drawn(m, -1, border(j, h)), drawn(m, 1, border(j, h)));
	return new THREE.LineSegments(
		new THREE.BufferGeometry().setFromPoints(points),
		new THREE.LineBasicMaterial({ color, transparent: true, opacity: GRID_OPACITY })
	);
}

/** The pixel (i, j) filled on the near face, under m: the one the point falls in. */
export function pixelCell(size: Vec3, i: number, j: number, m: Mat4, color: string): THREE.Mesh {
	const [x0, x1] = [border(i, size.x), border(i + 1, size.x)];
	const [y0, y1] = [border(j, size.y), border(j + 1, size.y)];
	const corners = [drawn(m, x0, y0), drawn(m, x1, y0), drawn(m, x1, y1), drawn(m, x0, y1)];
	const geometry = new THREE.BufferGeometry().setFromPoints(corners);
	geometry.setIndex([0, 1, 2, 0, 2, 3]);
	return new THREE.Mesh(
		geometry,
		new THREE.MeshBasicMaterial({
			color,
			transparent: true,
			opacity: PIXEL_OPACITY,
			side: THREE.DoubleSide,
			depthWrite: false
		})
	);
}

/**
 * Labels under m at the stage t: "NDC cube -1..1" while it is still near the cube, then the
 * screen's size, and its corners (0, 0) at the bottom left and (width, height) at the top
 * right, where pixels are counted from.
 */
export function screenLabels(size: Vec3, m: Mat4, t: number, color: string): THREE.Object3D[] {
	const at = (text: string, p: THREE.Vector3, height?: number) => {
		const label = textSprite(text, color, height);
		label.position.copy(p);
		return label;
	};
	if (t < 0.5) return [at('NDC cube -1..1', drawn(m, 0, 1.45, 0), 0.35)];
	const top = drawn(m, 0, 1, NEAR_Z).add(new THREE.Vector3(0, 0.7, 0));
	return [
		at(`screen ${size.x} x ${size.y} px`, top),
		at('(0, 0)', drawn(m, -1, -1).add(new THREE.Vector3(-0.6, -0.4, 0)), 0.35),
		at(`(${size.x}, ${size.y})`, drawn(m, 1, 1).add(new THREE.Vector3(0.6, 0.4, 0)), 0.35)
	];
}
