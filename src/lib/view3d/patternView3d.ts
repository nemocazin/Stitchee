import { fromThrowable, type Result } from 'neverthrow';
import { DirectionalLight, HemisphereLight, Scene, Vector3, WebGLRenderer, type Mesh } from 'three';
import { createFabric, createFabricMaterials, getFrameMargin } from './createFabric';
import { createThreadMaterials, createThreads } from './createThreads';
import { OrbitCamera } from './orbitCamera';
import { createFabricTexture, createThreadTexture } from './textures';
import type { Fabric } from '$lib/pattern/cellPosition';
import type { Pattern } from '$lib/pattern/pattern';
import { log } from '$lib/shared/log';

/** Direction of the light: from the top left, as on a desk. */
const LIGHT_DIRECTION = new Vector3(-0.6, 0.8, 1).normalize();

/** Size of the pattern from which the shadows are too small to be seen, in cells. */
const MAX_SHADOW_SIZE = 250;
const SHADOW_MAP_SIZE = 4096;

/** Reason why the pattern cannot be shown in 3D: the graphics card cannot be used. */
export type View3dError = 'webglUnavailable';

/**
 * Shows a pattern in 3D, and lets the user turn around it.
 * @details An image is only drawn when something changes, so that nothing is computed while the user looks at it.
 */
export class PatternView3d {
    readonly #camera: OrbitCamera;
    readonly #canvas: HTMLCanvasElement;
    #fabric: Fabric | undefined;
    readonly #fabricMaterials = createFabricMaterials(createFabricTexture());
    #fabricMeshes: Mesh[] = [];
    #frameRequest: number | undefined;
    readonly #light = new DirectionalLight('white', 2.6);
    readonly #renderer: WebGLRenderer;
    readonly #scene = new Scene();
    readonly #threadMaterials = createThreadMaterials(createThreadTexture());
    #threads: Mesh[] = [];

    /**
     * Prepares an empty view.
     * @param canvas The canvas to draw on.
     */
    constructor(canvas: HTMLCanvasElement) {
        this.#renderer = new WebGLRenderer({ alpha: true, antialias: true, canvas });
        const fabricTexture = this.#fabricMaterials.cloth.map;
        if (fabricTexture) {
            fabricTexture.anisotropy = this.#renderer.capabilities.getMaxAnisotropy();
        }

        // The light does not move, so the shadows only change with the pattern.
        this.#renderer.shadowMap.enabled = true;
        this.#renderer.shadowMap.autoUpdate = false;
        this.#light.shadow.mapSize.set(SHADOW_MAP_SIZE, SHADOW_MAP_SIZE);
        this.#light.shadow.normalBias = 0.02;
        this.#scene.add(new HemisphereLight('white', '#f3dfe3', 2.1), this.#light);

        this.#camera = new OrbitCamera(canvas, this.#requestFrame);
        this.#canvas = canvas;
        canvas.addEventListener('webglcontextrestored', this.#drawAgain);
    }

    /**
     * Draws everything again, including the shadows.
     * @details It is also needed after the graphics card has restarted, for example when the computer wakes up.
     */
    readonly #drawAgain = (): void => {
        this.#renderer.shadowMap.needsUpdate = true;
        this.#requestFrame();
    };

    /** Asks for a new image. Several changes before the next one are drawn together. */
    readonly #requestFrame = (): void => {
        this.#frameRequest ??= requestAnimationFrame(() => {
            this.#frameRequest = undefined;
            this.#camera.update();
            this.#renderer.render(this.#scene, this.#camera.camera);
        });
    };

    /** Shows the whole pattern, from the first direction. */
    resetView(): void {
        if (this.#fabric) {
            this.#camera.fit(this.#fabric, getFrameMargin(this.#fabric));
            this.#requestFrame();
        }
    }

    /**
     * Changes the color of the frame.
     * @param color The color, as #RRGGBB.
     */
    setFrameColor(color: string): void {
        this.#fabricMaterials.frame.color.set(color);
        this.#requestFrame();
    }

    /**
     * Shows a pattern. The view stays the same if its size does not change.
     * @param pattern The pattern.
     */
    setPattern(pattern: Pattern): void {
        this.#remove(this.#threads);
        this.#threads = createThreads(pattern, this.#threadMaterials);
        this.#scene.add(...this.#threads);

        const { columns, rows, shape } = pattern;
        const previous = this.#fabric;
        if (previous?.columns !== columns || previous.rows !== rows || previous.shape !== shape) {
            this.#setFabric({ columns, rows, shape });
        }
        this.#drawAgain();
    }

    /**
     * Changes the size of the image.
     * @param width The width, in CSS pixels.
     * @param height The height, in CSS pixels.
     * @param pixelRatio The number of pixels of the screen for each CSS pixel.
     */
    setSize(width: number, height: number, pixelRatio: number): void {
        if (width === 0 || height === 0) {
            return;
        }
        this.#renderer.setPixelRatio(pixelRatio);
        this.#renderer.setSize(width, height, false);
        this.#camera.setAspect(width / height);
        this.#requestFrame();
    }

    /** Frees the memory of the graphics card. The view cannot be used anymore. */
    dispose(): void {
        if (this.#frameRequest !== undefined) {
            cancelAnimationFrame(this.#frameRequest);
        }
        this.#canvas.removeEventListener('webglcontextrestored', this.#drawAgain);
        this.#camera.dispose();
        this.#remove(this.#threads);
        this.#remove(this.#fabricMeshes);
        this.#threadMaterials.surface.map?.dispose();
        this.#threadMaterials.surface.dispose();
        this.#threadMaterials.depth.dispose();
        this.#fabricMaterials.cloth.map?.dispose();
        this.#fabricMaterials.cloth.dispose();
        this.#fabricMaterials.frame.dispose();
        this.#light.dispose();
        this.#renderer.dispose();
    }

    /**
     * Replaces the fabric, then shows all of it.
     * @param fabric The new fabric.
     */
    #setFabric(fabric: Fabric): void {
        this.#remove(this.#fabricMeshes);
        this.#fabric = fabric;
        this.#fabricMeshes = createFabric(fabric, this.#fabricMaterials);
        this.#scene.add(...this.#fabricMeshes);

        // The light must cover the whole pattern.
        const size = Math.max(fabric.columns, fabric.rows);
        const { camera } = this.#light.shadow;
        const reach = size * 0.8 + 2;
        this.#light.position.copy(LIGHT_DIRECTION).multiplyScalar(size + 5);
        this.#light.castShadow = size <= MAX_SHADOW_SIZE;
        camera.left = -reach;
        camera.right = reach;
        camera.top = reach;
        camera.bottom = -reach;
        camera.near = 0.1;
        camera.far = size * 2.5 + 10;
        camera.updateProjectionMatrix();
        this.resetView();
    }

    /**
     * Removes some objects, and frees the memory of their shapes.
     * @param meshes The objects.
     */
    #remove(meshes: Mesh[]): void {
        this.#scene.remove(...meshes);
        for (const { geometry } of meshes) {
            geometry.dispose();
        }
    }
}

/**
 * Creates an empty view.
 * @param canvas The canvas to draw on.
 * @returns The view, or an error if 3D is not available.
 */
export const createPatternView3d: (canvas: HTMLCanvasElement) => Result<PatternView3d, View3dError> = fromThrowable(
    canvas => new PatternView3d(canvas),
    error => {
        log.error('The 3D view cannot be created.', error);
        return 'webglUnavailable';
    },
);
