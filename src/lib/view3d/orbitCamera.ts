import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { PatternSize } from '$lib/pattern/creation/patternSize';

const FIELD_OF_VIEW = 35;

/** Direction from which the pattern is first seen: a little from the right and from above. */
const START_DIRECTION = new Vector3(0.35, 0.3, 1).normalize();

/** Largest angle on each side. The back of the fabric is not drawn, so it cannot be seen. */
const MAX_ANGLE = MathUtils.degToRad(80);

/** Space left around the pattern when it is shown entirely. */
const FIT_MARGIN = 1.22;

/** Smallest distance of the camera, in cells. */
const MIN_DISTANCE = 3;

/** The camera that shows a pattern in 3D. The user can turn around the pattern, move it and zoom on it. */
export class OrbitCamera {
    readonly camera = new PerspectiveCamera(FIELD_OF_VIEW);
    readonly #controls: OrbitControls;
    #size: PatternSize = { columns: 0, rows: 0 };

    /**
     * Starts to listen to the pointer.
     * @param canvas The canvas on which the pattern is drawn.
     * @param onChange Called when the camera moves.
     */
    constructor(canvas: HTMLCanvasElement, onChange: () => void) {
        this.#controls = new OrbitControls(this.camera, canvas);
        this.#controls.enableDamping = !matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.#controls.zoomToCursor = true;
        this.#controls.minAzimuthAngle = -MAX_ANGLE;
        this.#controls.maxAzimuthAngle = MAX_ANGLE;
        this.#controls.minPolarAngle = Math.PI / 2 - MAX_ANGLE;
        this.#controls.maxPolarAngle = Math.PI / 2 + MAX_ANGLE;
        this.#controls.minDistance = MIN_DISTANCE;
        this.#controls.addEventListener('change', onChange);
    }

    /**
     * Changes the shape of the view.
     * @param aspect The width of the view, divided by its height.
     */
    setAspect(aspect: number): void {
        this.camera.aspect = aspect;
    }

    /**
     * Shows a whole pattern, from the first direction.
     * @param size The number of cells on each side.
     * @param margin The space taken by the frame on each side, in cells.
     */
    fit(size: PatternSize, margin: number): void {
        this.#size = size;

        // Distance from which the height of the pattern fits, or its width if the view is narrow.
        const height = Math.max(size.rows + margin * 2, (size.columns + margin * 2) / this.camera.aspect);
        const distance = (height / 2 / Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2))) * FIT_MARGIN;
        this.#controls.maxDistance = distance * 2;
        this.#controls.target.set(0, 0, 0);
        this.camera.position.copy(START_DIRECTION).multiplyScalar(distance);

        // Unlike an update, a reset also stops the movement that continues after the user releases the pointer.
        this.#controls.saveState();
        this.#controls.reset();
    }

    /**
     * Prepares the camera for the next image.
     * @details The movement continues for a moment after the user releases the pointer, so it can call `onChange` again.
     */
    update(): void {
        this.#controls.update();

        // Prevent the user from losing the pattern.
        const { target } = this.#controls;
        const { columns, rows } = this.#size;
        const limit = new Vector3(columns / 2, rows / 2, 0);
        const nearestTarget = target.clone().clamp(limit.clone().negate(), limit);
        this.camera.position.add(nearestTarget).sub(target);
        target.copy(nearestTarget);

        // The heights are more precise when these distances are close to each other.
        const distance = this.camera.position.distanceTo(target);
        this.camera.near = distance * 0.05;
        this.camera.far = distance + Math.max(columns, rows) * 2;
        this.camera.updateProjectionMatrix();
    }

    /** Stops listening to the pointer. */
    dispose(): void {
        this.#controls.dispose();
    }
}
