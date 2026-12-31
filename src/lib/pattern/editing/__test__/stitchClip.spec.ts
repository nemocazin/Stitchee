import { describe, expect, it } from 'vitest';
import { createBlankPattern } from '../../creation/createBlankPattern';
import { EMPTY_CELL, getStitchCode, type Pattern } from '../../pattern';
import { copyStitches, listPastedCells, placeClip } from '../stitchClip';

const CROSS = getStitchCode('cross');

/** A square of ten cells on each side, filled with crosses. */
const PATTERN: Pattern = {
    ...createBlankPattern({ columns: 10, rows: 10 }, 'square'),
    stitchCodes: new Uint8Array(100).fill(CROSS),
};

describe('stitchClip', () => {
    it('should only copy the given stitches', () => {
        const clip = copyStitches(PATTERN, [12, 23]);
        expect(clip).toMatchObject({ columns: 2, rows: 2 });
        expect(Array.from(clip.stitchCodes)).toEqual([CROSS, EMPTY_CELL, EMPTY_CELL, CROSS]);
    });

    it('should place the top left corner on a cell, and keep them in the pattern', () => {
        const clip = copyStitches(PATTERN, [0, 22]);
        expect(placeClip(PATTERN, clip, 55)).toEqual({ left: 5, top: 5 });
        expect(placeClip(PATTERN, clip, 0)).toEqual({ left: 0, top: 0 });
        expect(placeClip(PATTERN, clip, 99)).toEqual({ left: 7, top: 7 });

        // The stitches are larger than the pattern.
        expect(placeClip(createBlankPattern({ columns: 2, rows: 2 }, 'square'), clip, 3)).toEqual({ left: 0, top: 0 });
    });

    it('should ignore the stitches outside of the fabric', () => {
        const clip = copyStitches(PATTERN, [0, 1, 10, 11]);
        expect(
            listPastedCells(createBlankPattern({ columns: 10, rows: 10 }, 'circle'), clip, { left: 0, top: 0 }),
        ).toEqual([]);
        expect(
            listPastedCells(createBlankPattern({ columns: 1, rows: 1 }, 'square'), clip, { left: 0, top: 0 }),
        ).toEqual([0]);
    });
});
