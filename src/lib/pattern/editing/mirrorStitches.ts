import { getCell, getCellPosition } from '../cellPosition';
import type { Pattern, Stitch } from '../pattern';

/**
 * The directions in which a drawing is reflected. With both of them, it is repeated in the four quarters of the pattern.
 * @property isHorizontal True to reflect the left side on the right one, and the other way around.
 * @property isVertical True to reflect the top side on the bottom one, and the other way around.
 */
export type Mirror = {
    isHorizontal: boolean;
    isVertical: boolean;
};

/** A mirror that does not reflect anything. */
export const NO_MIRROR: Mirror = { isHorizontal: false, isVertical: false };

/** Every stitch once its left and right sides are swapped. */
const HORIZONTAL_REFLECTIONS: Record<Stitch, Stitch> = {
    bottom: 'bottom',
    bottomLeft: 'bottomRight',
    bottomRight: 'bottomLeft',
    cross: 'cross',
    diagonalDown: 'diagonalUp',
    diagonalUp: 'diagonalDown',
    left: 'right',
    right: 'left',
    top: 'top',
    topLeft: 'topRight',
    topRight: 'topLeft',
};

/** Every stitch once its top and bottom sides are swapped. */
const VERTICAL_REFLECTIONS: Record<Stitch, Stitch> = {
    bottom: 'top',
    bottomLeft: 'topLeft',
    bottomRight: 'topRight',
    cross: 'cross',
    diagonalDown: 'diagonalUp',
    diagonalUp: 'diagonalDown',
    left: 'left',
    right: 'right',
    top: 'bottom',
    topLeft: 'bottomLeft',
    topRight: 'bottomRight',
};

/**
 * Finds all the stitches to draw when some cells are reflected.
 * @details When a cell is drawn on both sides of the mirror, the last one wins, so that the result is always symmetrical.
 * A cell in the middle of the pattern is its own reflection: it keeps the original stitch.
 * @param pattern The size of the pattern, whose center is the one of the mirror.
 * @param cells The positions of the drawn cells, from the first to the last one.
 * @param stitch The stitch drawn in these cells.
 * @param mirror The directions of the reflection.
 * @returns The stitch of each cell to draw, by position. It contains the original cells.
 */
export function mirrorStitches(
    { columns, rows }: Pick<Pattern, 'columns' | 'rows'>,
    cells: number[],
    stitch: Stitch,
    { isHorizontal, isVertical }: Mirror,
): Map<number, Stitch> {
    const stitches = new Map<number, Stitch>();
    for (const cell of cells) {
        const { column, row } = getCellPosition(cell, columns);
        const oppositeColumn = columns - 1 - column;
        const oppositeRow = rows - 1 - row;

        // The original cell is the last one, in case it is its own reflection.
        if (isHorizontal && isVertical) {
            const oppositeStitch = VERTICAL_REFLECTIONS[HORIZONTAL_REFLECTIONS[stitch]];
            stitches.set(getCell({ column: oppositeColumn, row: oppositeRow }, columns), oppositeStitch);
        }
        if (isHorizontal) {
            stitches.set(getCell({ column: oppositeColumn, row }, columns), HORIZONTAL_REFLECTIONS[stitch]);
        }
        if (isVertical) {
            stitches.set(getCell({ column, row: oppositeRow }, columns), VERTICAL_REFLECTIONS[stitch]);
        }
        stitches.set(cell, stitch);
    }
    return stitches;
}
