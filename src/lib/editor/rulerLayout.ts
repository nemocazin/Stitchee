import type { Point } from './editorTypes';
import type { EditorView } from './editorView.svelte';
import type { Measure } from './tools/editorTool';
import { clamp } from '$lib/shared/clamp';
import type { CellBounds } from '$lib/pattern/cellBounds';
import type { CellPosition } from '$lib/pattern/cellPosition';

/** The path stays visible when the cells are smaller than this, in pixels. */
const MIN_THICKNESS = 4;

/** Distance between the center of a label and the path, in pixels. */
const LABEL_DISTANCE = 20;

/** Smallest distance between the center of a label and the sides of the view, in pixels. */
const LABEL_MARGIN = 28;

/** The size of the view, and the place of the pattern in it. */
type RulerView = Pick<EditorView, 'cell' | 'height' | 'origin' | 'width'>;

/**
 * A rectangle in the view, in pixels.
 * @property height The height.
 * @property width The width.
 * @property x The position of the left side.
 * @property y The position of the top side.
 */
export type Box = Point & {
    height: number;
    width: number;
};

/**
 * A number of cells to show next to the path.
 * @property center The position of its center in the view.
 * @property count The number of cells.
 */
export type RulerLabel = {
    center: Point;
    count: number;
};

/**
 * Everything to draw for a measure.
 * @property columnLabel The number of cells of the horizontal part, or undefined if both cells are in the same column.
 * @property ends The place of the first cell, then of the second one.
 * @property path The place of each part of the path.
 * @property rowLabel The number of cells of the vertical part, or undefined if both cells are in the same row.
 */
export type RulerLayout = {
    columnLabel: RulerLabel | undefined;
    ends: Box[];
    path: Box[];
    rowLabel: RulerLabel | undefined;
};

/**
 * Computes the place of some cells in the view.
 * @param bounds The cells.
 * @param view The view of the pattern.
 * @returns The place of the cells, which is slightly larger if they are too small to be seen.
 */
function getBox({ bottom, left, right, top }: CellBounds, { cell, origin }: RulerView): Box {
    const width = Math.max(MIN_THICKNESS, (right - left) * cell);
    const height = Math.max(MIN_THICKNESS, (bottom - top) * cell);
    return {
        height,
        width,
        x: origin.x + ((left + right) / 2) * cell - width / 2,
        y: origin.y + ((top + bottom) / 2) * cell - height / 2,
    };
}

/**
 * Computes the place of a single cell in the view.
 * @param position The position of the cell.
 * @param view The view of the pattern.
 * @returns The place of the cell.
 */
function getCellBox({ column, row }: CellPosition, view: RulerView): Box {
    return getBox({ bottom: row + 1, left: column, right: column + 1, top: row }, view);
}

/**
 * Finds the cell at the opposite of the corner, which is on none of the parts of the path.
 * @param measure The cells to join.
 * @returns The column where the horizontal part ends, and the row where the vertical one ends.
 */
function getOppositeCorner({ corner, end, start }: Measure): CellPosition {
    // The corner has the column of one of the cells, and the row of the other one.
    return { column: start.column + end.column - corner.column, row: start.row + end.row - corner.row };
}

/**
 * Finds the horizontal part of the path, which contains the corner.
 * @param measure The cells to join.
 * @returns The cells of this part.
 */
function getHorizontalPart({ corner, end, start }: Measure): CellBounds {
    return {
        bottom: corner.row + 1,
        left: Math.min(start.column, end.column),
        right: Math.max(start.column, end.column) + 1,
        top: corner.row,
    };
}

/**
 * Finds the vertical part of the path.
 * @param measure The cells to join.
 * @returns The cells of this part, without the corner. They are empty if both cells are in the same row.
 */
function getVerticalPart(measure: Measure): CellBounds {
    const { corner } = measure;
    const { row } = getOppositeCorner(measure);
    const columns = { left: corner.column, right: corner.column + 1 };
    if (row > corner.row) {
        return { ...columns, bottom: row + 1, top: corner.row + 1 };
    }
    return { ...columns, bottom: corner.row, top: row };
}

/**
 * Moves the center of a label so that the label stays in the view.
 * @param position The position of the center on one axis.
 * @param viewSize The size of the view on this axis.
 * @returns The closest position in the view.
 */
function keepInView(position: number, viewSize: number): number {
    return clamp(position, LABEL_MARGIN, viewSize - LABEL_MARGIN);
}

/**
 * Finds the middle of the part of a line that is in the view.
 * @param start The start of the line on its axis.
 * @param length The length of the line.
 * @param viewSize The size of the view on this axis.
 * @returns The position of the middle.
 */
function getVisibleMiddle(start: number, length: number, viewSize: number): number {
    return (keepInView(start, viewSize) + keepInView(start + length, viewSize)) / 2;
}

/**
 * Places the number of cells of the horizontal part, on the side opposite the vertical one.
 * @param measure The cells to join.
 * @param box The place of the horizontal part.
 * @param view The view of the pattern.
 * @returns The label, or undefined if there is nothing to count.
 */
function getColumnLabel(measure: Measure, box: Box, view: RulerView): RulerLabel | undefined {
    const { corner, end, start } = measure;
    if (end.column === start.column) {
        return undefined;
    }

    let y = box.y - LABEL_DISTANCE;
    if (getOppositeCorner(measure).row < corner.row) {
        y = box.y + box.height + LABEL_DISTANCE;
    }
    return {
        center: { x: getVisibleMiddle(box.x, box.width, view.width), y: keepInView(y, view.height) },
        count: Math.abs(end.column - start.column),
    };
}

/**
 * Places the number of cells of the vertical part, on the side opposite the horizontal one.
 * @param measure The cells to join.
 * @param box The place of the vertical part.
 * @param view The view of the pattern.
 * @returns The label, or undefined if there is nothing to count.
 */
function getRowLabel(measure: Measure, box: Box, view: RulerView): RulerLabel | undefined {
    const { corner, end, start } = measure;
    if (end.row === start.row) {
        return undefined;
    }

    let x = box.x + box.width + LABEL_DISTANCE;
    if (getOppositeCorner(measure).column > corner.column) {
        x = box.x - LABEL_DISTANCE;
    }
    return {
        center: { x: keepInView(x, view.width), y: getVisibleMiddle(box.y, box.height, view.height) },
        count: Math.abs(end.row - start.row),
    };
}

/**
 * Places a measure in the view.
 * @details The path has a horizontal part and a vertical one. The first cell is not counted.
 * @param measure The cells to join.
 * @param view The view of the pattern.
 * @returns Everything to draw, in pixels.
 */
export function getRulerLayout(measure: Measure, view: RulerView): RulerLayout {
    const { end, start } = measure;
    const horizontalBox = getBox(getHorizontalPart(measure), view);
    const verticalBox = getBox(getVerticalPart(measure), view);

    const path = [horizontalBox];
    if (end.row !== start.row) {
        path.push(verticalBox);
    }

    return {
        columnLabel: getColumnLabel(measure, horizontalBox, view),
        ends: [getCellBox(start, view), getCellBox(end, view)],
        path,
        rowLabel: getRowLabel(measure, verticalBox, view),
    };
}
