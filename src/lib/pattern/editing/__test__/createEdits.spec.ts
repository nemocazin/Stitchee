import { describe, expect, it } from 'vitest';
import { EMPTY_CELL, getStitchCode, type Pattern } from '../../pattern';
import {
    createCellColorEdit,
    createColorFillEdit,
    createDrawEdit,
    createEraseEdit,
    createFillEdit,
    createPaletteEdit,
    createPasteEdit,
    createStitchEdit,
} from '../createEdits';
import { applyEdit, hasCellChanges, revertEdit, type PatternEdit } from '../patternEdit';
import { copyStitches } from '../stitchClip';

const CROSS = getStitchCode('cross');

/** Two red crosses, a blue one, then an empty cell. */
const PATTERN: Pattern = {
    colorIndexes: Uint16Array.of(0, 0, 1, 0),
    columns: 4,
    palette: [
        { count: 2, hex: '#FF0000' },
        { count: 1, hex: '#0000FF' },
    ],
    rows: 1,
    shape: 'square',
    stitchCodes: Uint8Array.of(CROSS, CROSS, CROSS, EMPTY_CELL),
};

/**
 * Applies an edit, and checks that it can be canceled.
 * @param edit The edit to apply.
 * @param original The pattern to edit.
 * @returns The new pattern.
 */
function applyAndCheck(edit: PatternEdit | undefined, original = PATTERN): Pattern {
    if (!edit) {
        return original;
    }
    const pattern = applyEdit(original, edit);
    expect(revertEdit(pattern, edit)).toEqual(original);
    return pattern;
}

describe('createEdits', () => {
    it('should paste stitches in a pattern that has other colors', () => {
        const clip = copyStitches(PATTERN, [0, 2]);
        const original: Pattern = {
            colorIndexes: new Uint16Array(8),
            columns: 4,
            palette: [{ count: 8, hex: '#0000FF' }],
            rows: 2,
            shape: 'square',
            stitchCodes: new Uint8Array(8).fill(getStitchCode('top')),
        };
        const pattern = applyAndCheck(createPasteEdit(original, clip, { left: 1, top: 1 }), original);

        // The cell between both stitches was not copied.
        const top = getStitchCode('top');
        expect(Array.from(pattern.stitchCodes)).toEqual([top, top, top, top, top, CROSS, top, CROSS]);
        expect(Array.from(pattern.colorIndexes)).toEqual([0, 0, 0, 0, 0, 1, 0, 0]);
        expect(pattern.palette).toEqual([
            { count: 7, hex: '#0000FF' },
            { count: 1, hex: '#FF0000' },
        ]);
    });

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

    it('should change a color of the palette', () => {
        const pattern = applyAndCheck(createPaletteEdit(PATTERN, 0, '#0000FF'));

        expect(pattern.palette.map(({ hex }) => hex)).toEqual(['#0000FF', '#0000FF']);
        expect(pattern.colorIndexes).toBe(PATTERN.colorIndexes);
    });

    it('should change the colors that have become the same together', () => {
        const merged = applyAndCheck(createPaletteEdit(PATTERN, 0, '#0000FF'));
        const pattern = applyAndCheck(createPaletteEdit(merged, 1, '#00FF00'), merged);

        expect(pattern.palette.map(({ hex }) => hex)).toEqual(['#00FF00', '#00FF00']);
    });

    it('should tell the changes of the cells from the ones of the palette', () => {
        const edits = [
            createPaletteEdit(PATTERN, 0, '#0000FF'),
            createEraseEdit(PATTERN, [0]),
            createFillEdit(PATTERN, 'top', '#0000FF'),
        ];
        expect(edits.map(edit => edit && hasCellChanges(edit))).toEqual([false, true, true]);
    });

    it('should not create an edit without any change', () => {
        expect(createStitchEdit(PATTERN, [0], 'cross')).toBeUndefined();
        expect(createCellColorEdit(PATTERN, [0], '#FF0000')).toBeUndefined();
        expect(createEraseEdit(PATTERN, [3])).toBeUndefined();
        expect(createPaletteEdit(PATTERN, 0, '#FF0000')).toBeUndefined();
    });
});
