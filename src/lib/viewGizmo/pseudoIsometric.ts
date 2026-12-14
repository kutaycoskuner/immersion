// -----------------------------------------------------------------------------------------
//   author          : Kutay Coskuner
//   ai-contributors : Claude Opus 5.5 (claude-opus-5-5)
//   last update     : 2026-12-13
//   disclaimer      : Provided as is, without warranty of any kind; use at your own risk.
//                     Check outputs before relying on them.
// -----------------------------------------------------------------------------------------
// The pseudo-isometric ("strategy game") camera, after the author's Unity tutorial
// (https://kutaycoskuner.github.io/blog/tutorials/20251114-unity_pseudoisometric/):
//   planar movement          W A S D   over the ground, relative to where the camera looks
//   quantized-step rotation  Q E       30 degrees a press around the target, eased
//   quantized-step zoom      R F       0.2 a press between 0.4 and 2, eased; the wheel too
// The camera's pitch is fixed: a turn also brings it back if the gizmo changed it.
// Works beside ViewController (gizmo, view keys, perspective switch): nothing is kept but the
// running turn and zoom, the rest is read from the camera each time. A turn the gizmo
// interferes with is given up.
// Scene contract: update(dt) once per frame before controls.update(); dispose() on unmount.
import { MathUtils, OrthographicCamera, Spherical, Vector3 } from 'three';
import type { ViewController } from './viewController';

const MOVE_SPEED = 7; // units a second at zoom scale 1
const TURN_STEP = MathUtils.degToRad(30);
const ZOOM = { min: 0.4, max: 2, step: 0.2 }; // scale of what is seen: 2 shows twice as much
const LERP_SPEED = 10; // of the way left, a second
const WHEEL_PAUSE_MS = 90; // a wheel notch is one step, a touchpad's stream of events is not many

export const CAMERA_HELP = 'WASD move · QE turn · RF zoom';

/** The next whole step from `value` in a direction; a value between two steps goes to the
 *  nearer end of its gap in that direction. */
export function nextStep(value: number, step: number, direction: 1 | -1, origin = 0): number {
	const steps = (value - origin) / step;
	const next = direction > 0 ? Math.floor(steps + 1e-3) + 1 : Math.ceil(steps - 1e-3) - 1;
	return origin + next * step;
}

/** lerp(a, b, t) with the t that gives the same motion at every frame rate. */
export function approach(a: number, b: number, dt: number): number {
	return a + (b - a) * (1 - Math.exp(-LERP_SPEED * dt));
}

export class PseudoIsometricCamera {
	private readonly pressed = new Set<string>();
	private readonly velocity = new Vector3();
	/** The angles a running turn goes to, and where it put the camera last. */
	private turn: { theta: number; phi: number; last: Spherical } | undefined;
	private zoomTo: number | undefined;
	private lastWheel = 0;
	private readonly home: Spherical;
	private readonly homeHeight: number;

	/** The camera's pitch, the turns' origin and zoom scale 1 are those at this moment.
	 *  `reach`: how far from the world's middle the target may be moved. */
	constructor(
		private readonly views: ViewController,
		private readonly canvas: HTMLElement,
		private readonly reach: number
	) {
		this.home = this.angles();
		this.homeHeight = this.halfHeight();
		window.addEventListener('keydown', this.onKeyDown);
		window.addEventListener('keyup', this.onKeyUp);
		window.addEventListener('blur', this.release);
		// before OrbitControls' own listener, which would zoom without steps
		canvas.addEventListener('wheel', this.onWheel, { capture: true, passive: false });
	}

	/** How much is seen, 1 at the start: twice as much at 2. */
	get scale(): number {
		return this.halfHeight() / this.homeHeight;
	}

	update(dt: number) {
		this.handleZoom(dt);
		this.handleRotation(dt);
		this.handleMovement(dt);
	}

	dispose() {
		window.removeEventListener('keydown', this.onKeyDown);
		window.removeEventListener('keyup', this.onKeyUp);
		window.removeEventListener('blur', this.release);
		this.canvas.removeEventListener('wheel', this.onWheel, { capture: true });
	}

	//				the three transforms
	//  --------------------------------------------------------------------------------------
	private handleMovement(dt: number) {
		const is = (code: string) => (this.pressed.has(code) ? 1 : 0);
		const { camera, controls } = this.views;
		// relative to the camera, without its vertical part
		const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
		const forward = new Vector3(0, 1, 0).cross(right);
		const wanted = right
			.multiplyScalar(is('KeyD') - is('KeyA'))
			.addScaledVector(forward, is('KeyW') - is('KeyS'))
			.normalize()
			.multiplyScalar(MOVE_SPEED * this.scale);
		for (const axis of ['x', 'z'] as const)
			this.velocity[axis] = approach(this.velocity[axis], wanted[axis], dt);
		if (this.velocity.length() < 0.01) return void this.velocity.set(0, 0, 0);
		const target = controls.target.clone().addScaledVector(this.velocity, dt);
		target.x = MathUtils.clamp(target.x, -this.reach, this.reach);
		target.z = MathUtils.clamp(target.z, -this.reach, this.reach);
		camera.position.add(target).sub(controls.target);
		controls.target.copy(target);
	}

	private handleRotation(dt: number) {
		if (!this.turn) return;
		const now = this.angles();
		const { last } = this.turn;
		if (Math.abs(now.theta - last.theta) + Math.abs(now.phi - last.phi) > 1e-3) {
			this.turn = undefined; // moved by the gizmo meanwhile
			return;
		}
		// the short way round
		const left = MathUtils.euclideanModulo(this.turn.theta - now.theta + Math.PI, 2 * Math.PI);
		const goal = now.theta + left - Math.PI;
		now.theta = approach(now.theta, goal, dt);
		now.phi = approach(now.phi, this.turn.phi, dt);
		const done = Math.abs(goal - now.theta) + Math.abs(this.turn.phi - now.phi) < 1e-3;
		if (done) now.set(now.radius, this.turn.phi, goal);
		const { camera, controls } = this.views;
		camera.position.setFromSpherical(now).add(controls.target);
		camera.lookAt(controls.target);
		this.turn = done ? undefined : { ...this.turn, last: this.angles() };
	}

	private handleZoom(dt: number) {
		if (this.zoomTo === undefined) return;
		const scale = approach(this.scale, this.zoomTo, dt);
		const done = Math.abs(scale - this.zoomTo) < 2e-3;
		this.setScale(done ? this.zoomTo : scale);
		if (done) this.zoomTo = undefined;
	}

	//				input
	//  --------------------------------------------------------------------------------------
	private rotate(direction: 1 | -1) {
		const from = this.turn?.theta ?? this.angles().theta;
		this.turn = {
			theta: nextStep(from, TURN_STEP, direction, this.home.theta),
			phi: this.home.phi,
			last: this.angles()
		};
	}

	private zoom(direction: 1 | -1) {
		const next = nextStep(this.zoomTo ?? this.scale, ZOOM.step, direction);
		this.zoomTo = MathUtils.clamp(next, ZOOM.min, ZOOM.max);
	}

	private readonly onKeyDown = (event: KeyboardEvent) => {
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target as HTMLElement | null;
		if (target?.closest?.('textarea, select, input:not([type="range"])')) return; // typing
		this.pressed.add(event.code);
		if (event.repeat) return; // a step per press
		if (event.code === 'KeyQ') this.rotate(-1);
		else if (event.code === 'KeyE') this.rotate(1);
		else if (event.code === 'KeyR') this.zoom(-1);
		else if (event.code === 'KeyF') this.zoom(1);
	};
	private readonly onKeyUp = (event: KeyboardEvent) => void this.pressed.delete(event.code);
	private readonly release = () => this.pressed.clear();

	private readonly onWheel = (event: WheelEvent) => {
		event.preventDefault();
		event.stopImmediatePropagation();
		if (!event.deltaY || event.timeStamp - this.lastWheel < WHEEL_PAUSE_MS) return;
		this.lastWheel = event.timeStamp;
		this.zoom(event.deltaY > 0 ? 1 : -1);
	};

	//				the camera as it is
	//  --------------------------------------------------------------------------------------
	private angles(): Spherical {
		const { camera, controls } = this.views;
		return new Spherical().setFromVector3(camera.position.clone().sub(controls.target));
	}

	/** Half the height seen at the target, in the world; both cameras. */
	private halfHeight(): number {
		const { camera, perspective, controls } = this.views;
		if (camera instanceof OrthographicCamera) return camera.top / camera.zoom;
		const distance = camera.position.distanceTo(controls.target);
		return distance * Math.tan(MathUtils.degToRad(perspective.fov / 2));
	}

	private setScale(scale: number) {
		const { camera, controls } = this.views;
		if (camera instanceof OrthographicCamera) {
			camera.zoom = camera.top / (scale * this.homeHeight);
			camera.updateProjectionMatrix();
		} else {
			const offset = camera.position.clone().sub(controls.target);
			camera.position.copy(controls.target).addScaledVector(offset, scale / this.scale);
		}
	}
}
