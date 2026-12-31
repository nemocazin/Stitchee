import { getCellPosition } from './cellPosition';

/**
 * A rectangle of cells.
 * @property bottom The row after the last one.
 * @property left The first column.
 * @property right The column after the last one.
 * @property top The first row.
 */
export type CellBounds = {
    bottom: number;
    left: number;
    right: number;
    top: number;
};

/**
 * Finds the smallest rectangle that contains some cells.
 * @param cells The positions of the cells, row by row.
 * @param columns The number of columns of the pattern.
 * @returns The rectangle. It is empty if there are no cells.
 */
export function getCellBounds(cells: number[], columns: number): CellBounds {
    if (cells.length === 0) {
        return { bottom: 0, left: 0, right: 0, top: 0 };
    }

    const bounds = { bottom: 0, left: Infinity, right: 0, top: Infinity };
    for (const cell of cells) {
        const { column, row } = getCellPosition(cell, columns);
        bounds.bottom = Math.max(bounds.bottom, row + 1);
        bounds.left = Math.min(bounds.left, column);
        bounds.right = Math.max(bounds.right, column + 1);
        bounds.top = Math.min(bounds.top, row);
    }
    return bounds;
}
