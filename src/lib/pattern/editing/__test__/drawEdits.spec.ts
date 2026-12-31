import { describe, expect, it } from 'vitest';
import { applyAndCheck, CROSS, PATTERN } from './editTesting';
import { EMPTY_CELL, getStitchCode, type Pattern } from '../../pattern';
import { createCellColorEdit, createDrawEdit, createEraseEdit, createStitchEdit } from '../drawEdits';

describe('drawEdits', () => {
    it('should change the stitch of a cell', () => {
        const pattern = applyAndCheck(createStitchEdit(PATTERN, [1], 'top'));

        expect(Array.from(pattern.stitchCodes)).toEqual([CROSS, getStitchCode('top'), CROSS, EMPTY_CELL]);
        expect(pattern.palette).toEqual(PATTERN.palette);
    });

    it('should use a color of the palette', () => {
        const pattern = applyAndCheck(createCellColorEdit(PATTERN, [0], '#0000FF'));

        expect(Array.from(pattern.colorIndexes)).toEqual([1, 0, 1, 0]);
        expect(pattern.palette.map(({ count }) => count)).toEqual([1, 2]);
    });

    it('should add a new color at the end of the palette', () => {
        const pattern = applyAndCheck(createCellColorEdit(PATTERN, [2], '#00FF00'));

        expect(Array.from(pattern.colorIndexes)).toEqual([0, 0, 2, 0]);
        expect(pattern.palette).toEqual([
            { count: 2, hex: '#FF0000' },
            { count: 0, hex: '#0000FF' },
            { count: 1, hex: '#00FF00' },
        ]);
    });

    it('should draw on full and empty cells', () => {
        const pattern = applyAndCheck(createDrawEdit(PATTERN, [0, 3], 'left', '#0000FF'));

        expect(Array.from(pattern.stitchCodes)).toEqual([getStitchCode('left'), CROSS, CROSS, getStitchCode('left')]);
        expect(Array.from(pattern.colorIndexes)).toEqual([1, 0, 1, 1]);
        expect(pattern.palette.map(({ count }) => count)).toEqual([1, 3]);
    });

    it('should not draw outside of a circle', () => {
        const circle: Pattern = {
            colorIndexes: new Uint16Array(16),
            columns: 4,
            palette: [],
            rows: 4,
            shape: 'circle',
            stitchCodes: new Uint8Array(16),
        };

        // The first cell is a corner of the pattern, and the other one is next to its center.
        const pattern = applyAndCheck(createDrawEdit(circle, [0, 5], 'cross', '#0000FF'), circle);
        expect(pattern.stitchCodes[0]).toBe(EMPTY_CELL);
        expect(pattern.stitchCodes[5]).toBe(CROSS);
    });

    it('should edit many cells at once', () => {
        const size = 300;
        const large: Pattern = {
            colorIndexes: new Uint16Array(size * size),
            columns: size,
            palette: [{ count: size * size, hex: '#FF0000' }],
            rows: size,
            shape: 'square',
            stitchCodes: new Uint8Array(size * size).fill(CROSS),
        };
        const cells = Array.from({ length: size * size - 1 }, (_, cell) => cell);
        const pattern = applyAndCheck(createCellColorEdit(large, cells, '#0000FF'), large);

        expect(pattern.palette.map(({ count }) => count)).toEqual([1, size * size - 1]);
        expect(pattern.colorIndexes.at(-1)).toBe(0);
        expect(createCellColorEdit(pattern, cells, '#0000FF')).toBeUndefined();
    });

    it('should erase cells', () => {
        const pattern = applyAndCheck(createEraseEdit(PATTERN, [0, 2, 3]));

        expect(Array.from(pattern.stitchCodes)).toEqual([EMPTY_CELL, CROSS, EMPTY_CELL, EMPTY_CELL]);
        expect(pattern.palette.map(({ count }) => count)).toEqual([1, 0]);
    });
});
