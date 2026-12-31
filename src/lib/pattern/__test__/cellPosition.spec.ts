import { describe, expect, it } from 'vitest';
import { findPathCorner, moveInside, type CellPosition, type Fabric } from '../cellPosition';
import { isInsideShape } from '../pattern';

/**
 * Creates the fabric of a circle.
 * @param size Its diameter.
 * @returns The fabric.
 */
function createCircle(size: number): Fabric {
    return { columns: size, rows: size, shape: 'circle' };
}

/**
 * Lists all the cells of the square around a circle.
 * @param size The diameter of the circle.
 * @returns The positions of the cells.
 */
function listCells(size: number): CellPosition[] {
    return Array.from({ length: size * size }, (_, cell) => ({ column: cell % size, row: Math.floor(cell / size) }));
}

describe('cellPosition', () => {
    it('should not move the cells of a square', () => {
        const fabric: Fabric = { columns: 20, rows: 10, shape: 'square' };
        expect(moveInside(fabric, { column: 19, row: 0 })).toEqual({ column: 19, row: 0 });
        expect(findPathCorner(fabric, { column: 0, row: 0 }, { column: 19, row: 9 })).toEqual({ column: 19, row: 0 });
    });

    it('should move any cell inside of the circle, and keep the ones that are already inside', () => {
        for (const size of [3, 4, 5, 10, 51]) {
            for (const cell of listCells(size)) {
                const moved = moveInside(createCircle(size), cell);
                expect(isInsideShape('circle', moved.column, moved.row, size)).toBe(true);
                if (isInsideShape('circle', cell.column, cell.row, size)) {
                    expect(moved).toEqual(cell);
                }
            }
        }
    });

    it('should keep the corner of every path inside of the circle', () => {
        const size = 12;
        const cells = listCells(size).filter(({ column, row }) => isInsideShape('circle', column, row, size));
        for (const start of cells) {
            const corners = cells.map(end => findPathCorner(createCircle(size), start, end));
            expect(corners.every(({ column, row }) => isInsideShape('circle', column, row, size))).toBe(true);
        }
    });
});
