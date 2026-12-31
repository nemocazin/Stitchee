import { describe, expect, it } from 'vitest';
import { applyAndCheck, CROSS, PATTERN } from './editTesting';
import { EMPTY_CELL, getStitchCode, type Pattern } from '../../pattern';
import { createColorFillEdit, createFillEdit } from '../fillEdits';
import { createPaletteEdit } from '../paletteEdit';

describe('fillEdits', () => {
    it('should fill all the cells of a color', () => {
        const pattern = applyAndCheck(createColorFillEdit(PATTERN, 0, 'top', '#0000FF'));

        expect(Array.from(pattern.stitchCodes)).toEqual([
            getStitchCode('top'),
            getStitchCode('top'),
            CROSS,
            EMPTY_CELL,
        ]);
        expect(pattern.palette.map(({ count }) => count)).toEqual([0, 3]);
    });

    it('should fill the colors that have become the same together', () => {
        const recolored = applyAndCheck(createPaletteEdit(PATTERN, 1, '#FF0000'));
        const pattern = applyAndCheck(createColorFillEdit(recolored, 0, 'cross', '#00FF00'), recolored);

        expect(pattern.palette.map(({ count }) => count)).toEqual([0, 0, 3]);
    });

    it('should only fill the empty cells from an empty one', () => {
        const pattern = applyAndCheck(createColorFillEdit(PATTERN, 3, 'cross', '#0000FF'));

        expect(Array.from(pattern.colorIndexes)).toEqual([0, 0, 1, 1]);
        expect(pattern.palette.map(({ count }) => count)).toEqual([2, 2]);
    });

    it('should fill all the cells', () => {
        const pattern = applyAndCheck(createFillEdit(PATTERN, 'top', '#00FF00'));

        expect(Array.from(pattern.stitchCodes)).toEqual(Array.from({ length: 4 }, () => getStitchCode('top')));
        expect(Array.from(pattern.colorIndexes)).toEqual([2, 2, 2, 2]);
        expect(pattern.palette).toEqual([
            { count: 0, hex: '#FF0000' },
            { count: 0, hex: '#0000FF' },
            { count: 4, hex: '#00FF00' },
        ]);
        expect(createFillEdit(pattern, 'top', '#00FF00')).toBeUndefined();
    });

    it('should not fill outside of a circle', () => {
        const circle: Pattern = {
            colorIndexes: new Uint16Array(16),
            columns: 4,
            palette: [],
            rows: 4,
            shape: 'circle',
            stitchCodes: new Uint8Array(16),
        };
        const pattern = applyAndCheck(createFillEdit(circle, 'cross', '#0000FF'), circle);

        expect(pattern.stitchCodes[0]).toBe(EMPTY_CELL);
        expect(pattern.stitchCodes[5]).toBe(CROSS);
        expect(pattern.palette[0]?.count).toBe(pattern.stitchCodes.filter(code => code === CROSS).length);
    });
});
