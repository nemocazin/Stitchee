import RulerIcon from '@lucide/svelte/icons/ruler';
import type { Point } from '../editorTypes';
import type { EditorView } from '../editorView.svelte';
import type { EditorTool, Measure, ToolPointer } from './editorTool';
import { m } from '$lib/generated/paraglide/messages.js';
import { findPathCorner, getCellPosition, moveInside, type CellPosition, type Fabric } from '$lib/pattern/cellPosition';
import type { PatternProject } from '$lib/project/patternProject.svelte';

/** Distance from which the pointer is dragged instead of clicked, in pixels. */
const MIN_DRAG_DISTANCE = 5;

/**
 * A measure, which can still be in progress.
 * @property fabric The measured fabric. The measure has no meaning for another one.
 * @property isComplete True once both cells are chosen.
 */
type RulerMeasure = Measure & {
    fabric: Fabric;
    isComplete: boolean;
};

/** Counts the cells between two cells, which are either clicked one after the other or joined by dragging. */
export class RulerTool implements EditorTool {
    readonly cursor = 'crosshair';
    readonly hasPencilOptions = false;
    readonly icon = RulerIcon;
    readonly key = 'r';
    readonly label = m.tool_ruler;
    readonly name = 'ruler';
    readonly usesPencilColor = false;

    #measure = $state.raw<RulerMeasure>();
    #isDragged = false;
    #pressedPoint: Point | undefined;
    readonly #project: PatternProject;
    readonly #view: EditorView;

    /**
     * Creates the tool.
     * @param project The project to measure.
     * @param view The view of the pattern.
     */
    constructor(project: PatternProject, view: EditorView) {
        this.#project = project;
        this.#view = view;
    }

    get measure(): RulerMeasure | undefined {
        const { pattern } = this.#project;
        const fabric = this.#measure?.fabric;
        const isSameSize = fabric?.columns === pattern?.columns && fabric?.rows === pattern?.rows;
        if (!isSameSize || fabric?.shape !== pattern?.shape) {
            return undefined;
        }
        return this.#measure;
    }

    /**
     * Chooses the first cell, or the second one. A click outside of the pattern removes the measure.
     * @param pointer The state of the pointer.
     */
    onPress({ point }: ToolPointer): void {
        const { pattern } = this.#project;
        const { measure } = this;
        this.#isDragged = false;
        this.#pressedPoint = undefined;

        if (!pattern || !this.#isOnFabric(point, pattern)) {
            this.#measure = undefined;
        } else if (measure && !measure.isComplete) {
            this.#moveEnd(measure, point);
            this.#complete();
        } else {
            const { columns, rows, shape } = pattern;
            const fabric = { columns, rows, shape };
            const cell = this.#findCell(point, fabric);
            this.#pressedPoint = point;
            this.#measure = { corner: cell, end: cell, fabric, isComplete: false, start: cell };
        }
    }

    /**
     * Moves the second cell while the pointer is pressed.
     * @param pointer The state of the pointer.
     */
    onMove(pointer: ToolPointer): void {
        const { point } = pointer;
        if (this.#pressedPoint) {
            const distance = Math.hypot(point.x - this.#pressedPoint.x, point.y - this.#pressedPoint.y);
            this.#isDragged ||= distance >= MIN_DRAG_DISTANCE;
        }
        this.onHover(pointer);
    }

    /**
     * Moves the second cell until it is chosen.
     * @param pointer The state of the pointer.
     */
    onHover({ point }: ToolPointer): void {
        const { measure } = this;
        if (measure && !measure.isComplete) {
            this.#moveEnd(measure, point);
        }
    }

    /** Chooses the second cell if the pointer was dragged. Otherwise, waits for another click. */
    onRelease(): void {
        if (this.#isDragged) {
            this.#complete();
        }
        this.#isDragged = false;
        this.#pressedPoint = undefined;
    }

    /** Removes the measure. */
    onClear(): void {
        this.#measure = undefined;
    }

    /**
     * Moves the second cell of a measure.
     * @param measure The measure to change.
     * @param point The position of the pointer.
     */
    #moveEnd(measure: RulerMeasure, point: Point): void {
        const { fabric, start } = measure;
        const end = this.#findCell(point, fabric);
        this.#measure = { ...measure, corner: findPathCorner(fabric, start, end), end };
    }

    /** Keeps the second cell where it is. */
    #complete(): void {
        if (this.#measure) {
            this.#measure = { ...this.#measure, isComplete: true };
        }
    }

    /**
     * Checks if the pointer is over the fabric.
     * @param point The position of the pointer.
     * @param fabric The fabric.
     * @returns False if it is outside of the pattern, or in a corner around the circle.
     */
    #isOnFabric(point: Point, { columns, shape }: Fabric): boolean {
        const { cell, origin } = this.#view;
        const radius = (columns * cell) / 2;
        const isInCircle = Math.hypot(point.x - origin.x - radius, point.y - origin.y - radius) <= radius;
        return this.#view.getCellAt(point.x, point.y) !== undefined && (shape !== 'circle' || isInCircle);
    }

    /**
     * Finds the cell inside of the fabric that is the closest to the pointer.
     * @param point The position of the pointer.
     * @param fabric The fabric.
     * @returns The position of the cell.
     */
    #findCell(point: Point, fabric: Fabric): CellPosition {
        const cell = this.#view.getClosestCell(point.x, point.y);
        return moveInside(fabric, getCellPosition(cell, fabric.columns));
    }
}
