import type { Point, ZoomDirection } from './editorTypes';
import { clamp } from '$lib/shared/clamp';
import { getCell } from '$lib/pattern/cellPosition';
import type { PatternSize } from '$lib/pattern/creation/patternSize';

/** Height of the options of a tool, which are shown over the top of the view, in pixels. */
export const OPTIONS_HEIGHT = 48;

/** Space kept around the pattern when it is fitted to the view, except at the top, in pixels. */
export const VIEW_MARGIN = 40;

/**
 * Space kept above the pattern when it is fitted to the view, in pixels.
 * @details The one of the options is always kept, so that the pattern does not move when another tool is selected.
 */
export const VIEW_MARGIN_TOP = OPTIONS_HEIGHT + 24;

/** Part of the pattern that always stays in the view, in pixels. */
const MIN_VISIBLE = 80;

// Zoom levels, 1 being the whole pattern fitted to the view.
const MIN_ZOOM = 0.25;
const MAX_ZOOM = 8;
const ZOOM_STEP = 1.25;

/** Whatever the size of the pattern, stitches can always be enlarged to this size, in pixels. */
const MAX_CELL = 40;

/**
 * Limits the position of the pattern, so that a part of it always stays in the view.
 * @param value The distance between the center of the pattern and the one of the fitted pattern, on one axis.
 * @param center The position of the center of the fitted pattern on this axis.
 * @param viewSize The size of the view on this axis, in pixels.
 * @param patternSize The size of the pattern on this axis, in pixels.
 * @returns The limited position.
 */
function clampOffset(value: number, center: number, viewSize: number, patternSize: number): number {
    const min = MIN_VISIBLE - patternSize / 2 - center;
    const max = viewSize - MIN_VISIBLE + patternSize / 2 - center;
    return clamp(value, Math.min(0, min), Math.max(0, max));
}

/**
 * The zoom and the position of the pattern in the editor.
 * @property canZoomIn True if the pattern can be enlarged.
 * @property canZoomOut True if the pattern can be reduced.
 * @property cell The size of a stitch, in pixels.
 * @property center The position of the center of the pattern when it is fitted to the view.
 * @property height The height of the view, in pixels.
 * @property offset The distance between the center of the pattern and its position when it is fitted to the view.
 * @property origin The position of the top left corner of the pattern, from the one of the view.
 * @property width The width of the view, in pixels.
 * @property zoom The zoom level, 1 being the whole pattern fitted to the view.
 */
export class EditorView {
    width = $state(0);
    height = $state(0);

    // Zoom and position asked by the user, before the limits are applied.
    #requestedZoom = $state(1);
    #requestedOffset = $state<Point>({ x: 0, y: 0 });

    readonly center = $derived<Point>({ x: this.width / 2, y: (this.height + VIEW_MARGIN_TOP - VIEW_MARGIN) / 2 });

    readonly #getPattern: () => PatternSize | undefined;
    readonly #fitCell = $derived.by(() => this.#computeFitCell());
    readonly #maxZoom = $derived(Math.max(MAX_ZOOM, MAX_CELL / this.#fitCell));

    // The limits depend on the pattern and on the window, so they are applied here rather than when zooming or panning.
    readonly zoom = $derived(clamp(this.#requestedZoom, MIN_ZOOM, this.#maxZoom));
    readonly cell = $derived(this.#fitCell * this.zoom);
    readonly offset = $derived.by(() => this.#computeOffset());
    readonly origin = $derived.by(() => this.#computeOrigin());

    readonly canZoomIn = $derived(this.zoom < this.#maxZoom);
    readonly canZoomOut = $derived(this.zoom > MIN_ZOOM);

    /**
     * Creates a view in which the whole pattern is visible.
     * @param getPattern Gives the current pattern, or undefined if there is none.
     */
    constructor(getPattern: () => PatternSize | undefined) {
        this.#getPattern = getPattern;
    }

    /**
     * Zooms in or out by one step.
     * @param direction The direction of the zoom.
     * @param point The point that stays at the same place, from the top left corner of the view.
     * By default, it is the center of the fitted pattern.
     */
    changeZoom(direction: ZoomDirection, point: Point = this.center): void {
        const { offset, zoom } = this;
        const nextZoom = clamp(zoom * ZOOM_STEP ** direction, MIN_ZOOM, this.#maxZoom);
        const ratio = nextZoom / zoom;

        // Move the pattern away from the point as much as it is enlarged.
        const x = point.x - this.center.x;
        const y = point.y - this.center.y;
        this.#requestedOffset = {
            x: x - (x - offset.x) * ratio,
            y: y - (y - offset.y) * ratio,
        };
        this.#requestedZoom = nextZoom;
    }

    /**
     * Moves the pattern.
     * @param deltaX The horizontal distance, in pixels.
     * @param deltaY The vertical distance, in pixels.
     */
    pan(deltaX: number, deltaY: number): void {
        const { x, y } = this.offset;
        this.#requestedOffset = { x: x + deltaX, y: y + deltaY };
    }

    /**
     * Finds the cell at a position of the view.
     * @param x The horizontal position, from the left side of the view.
     * @param y The vertical position, from the top side of the view.
     * @returns The position of the cell, row by row, or undefined if it is outside of the pattern.
     */
    getCellAt(x: number, y: number): number | undefined {
        const { columns, rows } = this.#getPattern() ?? { columns: 0, rows: 0 };
        const column = Math.floor((x - this.origin.x) / this.cell);
        const row = Math.floor((y - this.origin.y) / this.cell);
        if (column < 0 || column >= columns || row < 0 || row >= rows) {
            return undefined;
        }
        return getCell({ column, row }, columns);
    }

    /**
     * Finds the cell of the pattern that is the closest to a position of the view.
     * @param x The horizontal position, from the left side of the view.
     * @param y The vertical position, from the top side of the view.
     * @returns The position of the cell, row by row.
     */
    getClosestCell(x: number, y: number): number {
        const { columns, rows } = this.#getPattern() ?? { columns: 1, rows: 1 };
        const column = clamp(Math.floor((x - this.origin.x) / this.cell), 0, columns - 1);
        const row = clamp(Math.floor((y - this.origin.y) / this.cell), 0, rows - 1);
        return getCell({ column, row }, columns);
    }

    /** Shows the whole pattern. */
    fit(): void {
        this.#requestedZoom = 1;
        this.#requestedOffset = { x: 0, y: 0 };
    }

    /**
     * Computes the size of a stitch when the whole pattern fits in the view.
     * @returns The size of a stitch, in pixels.
     */
    #computeFitCell(): number {
        const pattern = this.#getPattern();
        if (!pattern) {
            return 1;
        }
        const availableWidth = Math.max(1, this.width - VIEW_MARGIN * 2);
        const availableHeight = Math.max(1, this.height - VIEW_MARGIN_TOP - VIEW_MARGIN);
        return Math.min(availableWidth / pattern.columns, availableHeight / pattern.rows);
    }

    /**
     * Applies the limits to the position asked by the user.
     * @returns The position of the center of the pattern.
     */
    #computeOffset(): Point {
        const { columns, rows } = this.#getPattern() ?? { columns: 0, rows: 0 };
        return {
            x: clampOffset(this.#requestedOffset.x, this.center.x, this.width, columns * this.cell),
            y: clampOffset(this.#requestedOffset.y, this.center.y, this.height, rows * this.cell),
        };
    }

    /**
     * Computes the position of the pattern in the view.
     * @returns The position of its top left corner.
     */
    #computeOrigin(): Point {
        const { columns, rows } = this.#getPattern() ?? { columns: 0, rows: 0 };
        return {
            x: this.center.x + this.offset.x - (columns * this.cell) / 2,
            y: this.center.y + this.offset.y - (rows * this.cell) / 2,
        };
    }
}
