import type { Point } from '../editorTypes';
import type { EditorView } from '../editorView.svelte';
import type { ToolPointer } from './editorTool';

/**
 * The cells crossed while the pointer is pressed.
 * @property cells The positions of the cells, from the first to the last one that was crossed.
 * @property group Identifies the cells, so that they are undone together.
 * @property lastCell The last crossed cell, if any.
 * @property lastPoint The last position of the pointer, from the top left corner of the view.
 */
type Stroke = {
    cells: Set<number>;
    group: symbol;
    lastCell: number | undefined;
    lastPoint: Point;
};

/** The base of the tools that change all the cells crossed by the pointer. */
export abstract class StrokeTool {
    readonly cursor = 'crosshair';

    #stroke: Stroke | undefined;
    readonly #view: EditorView;

    /**
     * Creates the tool.
     * @param view The view of the pattern.
     */
    constructor(view: EditorView) {
        this.#view = view;
    }

    /**
     * Changes the cells of the stroke.
     * @param cells The positions of all the cells crossed since the pointer is pressed, the last one being at the end.
     * @param group Identifies the stroke, so that it is undone at once.
     */
    protected abstract changeCells(cells: number[], group: symbol): void;

    /**
     * Starts a stroke.
     * @param pointer The state of the pointer.
     */
    onPress({ point }: ToolPointer): void {
        this.#stroke = { cells: new Set(), group: Symbol('stroke'), lastCell: undefined, lastPoint: point };
        this.#continueStroke(this.#stroke, point);
    }

    /**
     * Continues the stroke.
     * @param pointer The state of the pointer.
     */
    onMove({ point }: ToolPointer): void {
        if (this.#stroke) {
            this.#continueStroke(this.#stroke, point);
        }
    }

    /** Ends the stroke. */
    onRelease(): void {
        this.#stroke = undefined;
    }

    /** Ends the stroke. */
    onCancel(): void {
        this.#stroke = undefined;
    }

    /**
     * Adds all the cells between the last position of the pointer and the new one.
     * @param stroke The stroke to continue.
     * @param point The new position of the pointer.
     */
    #continueStroke(stroke: Stroke, point: Point): void {
        const { cells, group, lastPoint } = stroke;
        const deltaX = point.x - lastPoint.x;
        const deltaY = point.y - lastPoint.y;
        const previousCell = stroke.lastCell;
        const previousCount = cells.size;

        // The pointer can move by several cells at once: check positions that are at most half a cell apart.
        const stepCount = Math.max(1, Math.ceil((Math.hypot(deltaX, deltaY) / this.#view.cell) * 2));
        for (let step = 1; step <= stepCount; step += 1) {
            const progress = step / stepCount;
            const cell = this.#view.getCellAt(lastPoint.x + deltaX * progress, lastPoint.y + deltaY * progress);
            if (cell !== undefined && cell !== stroke.lastCell) {
                // A cell that is crossed again goes back to the end.
                cells.delete(cell);
                cells.add(cell);
                stroke.lastCell = cell;
            }
        }

        stroke.lastPoint = point;
        if (cells.size > previousCount || stroke.lastCell !== previousCell) {
            this.changeCells([...cells], group);
        }
    }
}
