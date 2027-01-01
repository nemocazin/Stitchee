import { getCellBounds } from '../cellBounds';
import { getCell, getCellPosition } from '../cellPosition';
import { EMPTY_CELL, isInsideShape, type Pattern } from '../pattern';
import { clamp } from '$lib/shared/clamp';

/**
 * Stitches copied from a pattern: the smallest rectangle that contains them.
 * @details It has its own palette, so it can be pasted even if the pattern has changed since.
 */
export type StitchClip = Pick<Pattern, 'colorIndexes' | 'columns' | 'palette' | 'rows' | 'stitchCodes'>;

/**
 * Where the top left corner of copied stitches is in a pattern.
 * @property left The column of the corner.
 * @property top The row of the corner.
 */
export type ClipPlacement = {
    left: number;
    top: number;
};

/**
 * Copies some stitches of a pattern.
 * @param pattern The pattern that contains the stitches.
 * @param cells The positions of the stitches. The other cells of the rectangle are empty in the copy.
 * @returns The copied stitches.
 */
export function copyStitches(pattern: Pattern, cells: number[]): StitchClip {
    const { bottom, left, right, top } = getCellBounds(cells, pattern.columns);
    const columns = right - left;
    const rows = bottom - top;
    const colorIndexes = new Uint16Array(columns * rows);
    const stitchCodes = new Uint8Array(columns * rows);
    for (const cell of cells) {
        const { column, row } = getCellPosition(cell, pattern.columns);
        const position = getCell({ column: column - left, row: row - top }, columns);
        colorIndexes[position] = pattern.colorIndexes[cell] ?? 0;
        stitchCodes[position] = pattern.stitchCodes[cell] ?? EMPTY_CELL;
    }
    return { colorIndexes, columns, palette: pattern.palette, rows, stitchCodes };
}

/**
 * Places the top left corner of copied stitches on a cell. Near a side, they are moved to stay in the pattern.
 * @param pattern The pattern in which they are pasted.
 * @param clip The copied stitches.
 * @param cell The position of the cell.
 * @returns Where to paste the stitches.
 */
export function placeClip(pattern: Pattern, clip: StitchClip, cell: number): ClipPlacement {
    const { column, row } = getCellPosition(cell, pattern.columns);
    return {
        left: clamp(column, 0, pattern.columns - clip.columns),
        top: clamp(row, 0, pattern.rows - clip.rows),
    };
}

/**
 * Lists the cells of a pattern that receive copied stitches.
 * @param pattern The pattern in which they are pasted.
 * @param clip The copied stitches. The ones that would be outside of the fabric are ignored.
 * @param placement Where the stitches are pasted.
 * @returns The positions of the cells, row by row.
 */
export function listPastedCells(pattern: Pattern, clip: StitchClip, { left, top }: ClipPlacement): number[] {
    const { columns, rows, shape } = pattern;
    const cells: number[] = [];
    clip.stitchCodes.forEach((stitchCode, position) => {
        const clipPosition = getCellPosition(position, clip.columns);
        const column = left + clipPosition.column;
        const row = top + clipPosition.row;
        const isInside = column < columns && row < rows && isInsideShape(shape, column, row, columns);
        if (stitchCode !== EMPTY_CELL && isInside) {
            cells.push(getCell({ column, row }, columns));
        }
    });
    return cells;
}
