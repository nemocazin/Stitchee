import { describe, expect, it } from 'vitest';
import { applyAndCheck, CROSS, PATTERN } from './editTesting';
import { isInsideShape } from '../../pattern';
import { createMoveEdit, limitOffset, moveCells } from '../moveEdit';

describe('createMoveEdit', () => {
    it('should move stitches over their own cells, and replace the other ones', () => {
        const pattern = applyAndCheck(createMoveEdit(PATTERN, [0, 1], { columns: 1, rows: 0 }));
        expect(Array.from(pattern.stitchCodes)).toEqual([0, CROSS, CROSS, 0]);
        expect(Array.from(pattern.colorIndexes.slice(1, 3))).toEqual([0, 0]);
        expect(pattern.palette.map(({ count }) => count)).toEqual([2, 0]);
    });

    it('should not change anything without any distance', () => {
        expect(createMoveEdit(PATTERN, [0, 1], { columns: 0, rows: 0 })).toBeUndefined();
    });
});

describe('moveCells', () => {
    it('should change the column and the row', () => {
        expect(moveCells([11, 12], { columns: -1, rows: 2 }, 10)).toEqual([30, 31]);
    });
});

describe('limitOffset', () => {
    it('should slide along the sides of a square', () => {
        const fabric = { columns: 10, rows: 8, shape: 'square' } as const;
        expect(limitOffset(fabric, [11, 12, 21], { columns: 20, rows: 3 })).toEqual({ columns: 7, rows: 3 });
        expect(limitOffset(fabric, [11, 12, 21], { columns: -4, rows: 9 })).toEqual({ columns: -1, rows: 5 });
    });

    it('should never lose a stitch around a circle', () => {
        const fabric = { columns: 20, rows: 20, shape: 'circle' } as const;
        const cells = [189, 190, 209, 210];
        expect(limitOffset(fabric, cells, { columns: 3, rows: -2 })).toEqual({ columns: 3, rows: -2 });
        for (const offset of [
            { columns: 9, rows: 9 },
            { columns: -9, rows: 2 },
            { columns: 4, rows: -30 },
        ]) {
            const limited = limitOffset(fabric, cells, offset);
            expect(Math.hypot(limited.columns, limited.rows)).toBeGreaterThan(4);
            for (const cell of moveCells(cells, limited, 20)) {
                expect(isInsideShape('circle', cell % 20, Math.floor(cell / 20), 20)).toBe(true);
            }
        }
    });
});
