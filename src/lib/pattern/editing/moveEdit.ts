import { createCellEdit } from './createCellEdit';
import type { PatternEdit } from './patternEdit';
import { getCellBounds } from '../cellBounds';
import { getCellPosition, type CellPosition, type Fabric } from '../cellPosition';
import { EMPTY_CELL, isInsideShape, type Pattern } from '../pattern';
import { clamp } from '$lib/shared/clamp';

/**
 * The distance between two places of the same stitches, in cells.
 * @property columns The distance to the right, or to the left if it is negative.
 * @property rows The distance to the bottom, or to the top if it is negative.
 */
export type CellOffset = {
    columns: number;
    rows: number;
};

/**
 * Finds the first and the last cell of each row. If they are inside of a circle, the ones between them are inside too.
 * @param cells The positions of the cells, row by row.
 * @param columns The number of columns of the pattern.
 * @returns The places of these cells.
 */
function findRowEnds(cells: number[], columns: number): CellPosition[] {
    return cells
        .map(cell => getCellPosition(cell, columns))
        .filter(({ row }, index, positions) => positions[index - 1]?.row !== row || positions[index + 1]?.row !== row);
}

/**
 * Shortens a move so that all the stitches stay on the fabric.
 * @details Near a side, the stitches slide along it. In a circle, they stop on their way to the wanted place.
 * @param fabric The fabric.
 * @param cells The positions of the stitches before the move, row by row.
 * @param offset The wanted distance.
 * @returns The possible distance.
 */
export function limitOffset(fabric: Fabric, cells: number[], offset: CellOffset): CellOffset {
    const { bottom, left, right, top } = getCellBounds(cells, fabric.columns);
    const columns = clamp(offset.columns, -left, fabric.columns - right);
    const rows = clamp(offset.rows, -top, fabric.rows - bottom);
    if (fabric.shape !== 'circle') {
        return { columns, rows };
    }

    const rowEnds = findRowEnds(cells, fabric.columns);
    const stepCount = Math.max(Math.abs(columns), Math.abs(rows));
    for (let step = stepCount; step > 0; step -= 1) {
        const shorterOffset = {
            columns: Math.round((columns * step) / stepCount),
            rows: Math.round((rows * step) / stepCount),
        };
        const isInside = rowEnds.every(({ column, row }) =>
            isInsideShape(fabric.shape, column + shorterOffset.columns, row + shorterOffset.rows, fabric.columns),
        );
        if (isInside) {
            return shorterOffset;
        }
    }
    return { columns: 0, rows: 0 };
}

/**
 * Finds the difference between the positions of a cell before and after a move.
 * @param offset The distance of the move.
 * @param columns The number of columns of the pattern.
 * @returns The number to add to the position of the cell.
 */
function getPositionChange(offset: CellOffset, columns: number): number {
    return offset.rows * columns + offset.columns;
}

/**
 * Finds where some cells are after a move.
 * @param cells The positions of the cells.
 * @param offset The distance, which must keep them in the pattern.
 * @param columns The number of columns of the pattern.
 * @returns The new positions, in the same order.
 */
export function moveCells(cells: number[], offset: CellOffset, columns: number): number[] {
    const change = getPositionChange(offset, columns);
    return cells.map(cell => cell + change);
}

/**
 * Creates an edit that moves some stitches. They replace the ones that are already there, and leave empty cells behind.
 * @param pattern The pattern to edit.
 * @param cells The positions of the stitches.
 * @param offset The distance, which must keep them in the pattern.
 * @returns The edit, or undefined if it would not change anything.
 */
export function createMoveEdit(pattern: Pattern, cells: number[], offset: CellOffset): PatternEdit | undefined {
    const { colorIndexes, columns, palette, stitchCodes } = pattern;
    const change = getPositionChange(offset, columns);
    const newCells = moveCells(cells, offset, columns);

    // A cell can lose a stitch and receive another one.
    const isReceiving = new Uint8Array(stitchCodes.length);
    for (const cell of newCells) {
        isReceiving[cell] = 1;
    }
    const emptiedCells = cells.filter(cell => isReceiving[cell] === 0);

    return createCellEdit(pattern, [...newCells, ...emptiedCells], palette, ({ colorIndex }, cell) => {
        if (isReceiving[cell] === 0) {
            return { colorIndex, stitchCode: EMPTY_CELL };
        }
        const oldCell = cell - change;
        return { colorIndex: colorIndexes[oldCell] ?? 0, stitchCode: stitchCodes[oldCell] ?? EMPTY_CELL };
    });
}
