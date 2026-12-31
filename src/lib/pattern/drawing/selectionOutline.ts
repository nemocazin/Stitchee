import type { PatternView } from './patternView';
import { getCellBounds } from '../cellBounds';
import { getCellPosition } from '../cellPosition';

// The outline is black with white borders, to be visible on any color.
const OUTLINE_COLOR = '#000000';
const OUTLINE_WIDTH = 2;
const BORDER_COLOR = '#ffffff';
const BORDER_WIDTH = 4;

/**
 * Finds the consecutive positions that are on the outline, so that they are drawn as a single line.
 * @param length The number of positions to check.
 * @param isOnOutline Checks if a position is on the outline.
 * @param addLine Called with the start and the end of each line.
 */
function findLines(
    length: number,
    isOnOutline: (position: number) => boolean,
    addLine: (start: number, end: number) => void,
): void {
    let start: number | undefined;
    for (let position = 0; position <= length; position += 1) {
        const isLine = position < length && isOnOutline(position);
        if (isLine) {
            start ??= position;
        } else if (start !== undefined) {
            addLine(start, position);
            start = undefined;
        }
    }
}

/**
 * Traces the outline of the selected cells, one unit being the size of a cell.
 * @param cells The positions of the selected cells, row by row.
 * @param columns The number of columns of the pattern.
 * @returns The outline, from the top left corner of the pattern.
 */
export function createSelectionOutline(cells: number[], columns: number): Path2D {
    const { bottom, left, right, top } = getCellBounds(cells, columns);
    const width = right - left;
    const height = bottom - top;

    // Mark the selected cells, with an empty border around them so that each cell has neighbors.
    const stride = width + 2;
    const mask = new Uint8Array(stride * (height + 2));
    for (const cell of cells) {
        const { column, row } = getCellPosition(cell, columns);
        mask[(row - top + 1) * stride + column - left + 1] = 1;
    }

    // Horizontal lines, between two cells of which only one is selected.
    const outline = new Path2D();
    for (let row = 0; row <= height; row += 1) {
        const first = (row + 1) * stride + 1;
        findLines(
            width,
            column => mask[first + column] !== mask[first + column - stride],
            (start, end) => {
                outline.moveTo(left + start, top + row);
                outline.lineTo(left + end, top + row);
            },
        );
    }

    // Vertical lines.
    for (let column = 0; column <= width; column += 1) {
        const first = stride + column + 1;
        findLines(
            height,
            row => mask[first + row * stride] !== mask[first + row * stride - 1],
            (start, end) => {
                outline.moveTo(left + column, top + start);
                outline.lineTo(left + column, top + end);
            },
        );
    }
    return outline;
}

/**
 * Draws the outline of the selected cells.
 * @param context The context to draw on.
 * @param outline The outline, one unit being the size of a cell.
 * @param view The view in which the pattern is drawn.
 */
export function drawSelectionOutline(context: CanvasRenderingContext2D, outline: Path2D, view: PatternView): void {
    // Only the path is enlarged, so that the lines keep the same width.
    const path = new Path2D();
    path.addPath(outline, new DOMMatrix([view.cell, 0, 0, view.cell, view.x, view.y]));

    context.lineCap = 'square';
    context.strokeStyle = BORDER_COLOR;
    context.lineWidth = BORDER_WIDTH;
    context.stroke(path);
    context.strokeStyle = OUTLINE_COLOR;
    context.lineWidth = OUTLINE_WIDTH;
    context.stroke(path);
}
