import RulerIcon from '@lucide/svelte/icons/ruler';
import type { Point } from '../editorTypes';
import type { EditorView } from '../editorView.svelte';
import type { CellPosition, EditorTool, Measure, ToolPointer } from './editorTool';
import { m } from '$lib/generated/paraglide/messages.js';
import type { Pattern } from '$lib/pattern/pattern';
import type { PatternProject } from '$lib/project/patternProject.svelte';

/** Distance from which the pointer is dragged instead of clicked, in pixels. */
const MIN_DRAG_DISTANCE = 5;

/**
 * A measure, which can still be in progress.
 * @property isComplete True once both cells are chosen.
 * @property size The size of the measured pattern. The measure has no meaning for another one.
 */
type RulerMeasure = Measure & {
    isComplete: boolean;
    size: Pick<Pattern, 'columns' | 'rows'>;
};

/** Counts the cells between two cells, which are either clicked one after the other or joined by dragging. */
export class RulerTool implements EditorTool {
    readonly cursor = 'crosshair';
    readonly hasPencilOptions = false;
    readonly icon = RulerIcon;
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
        const size = this.#measure?.size;
        if (!pattern || size?.columns !== pattern.columns || size.rows !== pattern.rows) {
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

        if (!pattern || this.#view.getCellAt(point.x, point.y) === undefined) {
            this.#measure = undefined;
        } else if (measure && !measure.isComplete) {
            this.#measure = { ...measure, end: this.#findCell(point, pattern.columns), isComplete: true };
        } else {
            const { columns, rows } = pattern;
            const cell = this.#findCell(point, columns);
            this.#pressedPoint = point;
            this.#measure = { end: cell, isComplete: false, size: { columns, rows }, start: cell };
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
            this.#measure = { ...measure, end: this.#findCell(point, measure.size.columns) };
        }
    }

    /** Chooses the second cell if the pointer was dragged. Otherwise, waits for another click. */
    onRelease(): void {
        if (this.#measure && this.#isDragged) {
            this.#measure = { ...this.#measure, isComplete: true };
        }
        this.#isDragged = false;
        this.#pressedPoint = undefined;
    }

    /** Removes the measure. */
    onClear(): void {
        this.#measure = undefined;
    }

    /**
     * Finds the cell of the pattern that is the closest to the pointer.
     * @param point The position of the pointer.
     * @param columns The number of columns of the pattern.
     * @returns The position of the cell.
     */
    #findCell(point: Point, columns: number): CellPosition {
        const cell = this.#view.getClosestCell(point.x, point.y);
        return { column: cell % columns, row: Math.floor(cell / columns) };
    }
}
