import { describe, expect, it } from 'vitest';
import { getStitchCode, type Pattern } from '../../pattern';
import { getCommonContent } from '../getCommonContent';

const PATTERN: Pattern = {
    colorIndexes: Uint16Array.of(0, 1, 2),
    columns: 3,
    palette: [
        { count: 1, hex: '#FF0000' },
        { count: 1, hex: '#FF0000' },
        { count: 1, hex: '#0000FF' },
    ],
    rows: 1,
    shape: 'square',
    stitchCodes: Uint8Array.of(getStitchCode('cross'), getStitchCode('top'), getStitchCode('top')),
};

describe('getCommonContent', () => {
    it('should give the color and the stitch of a single cell', () => {
        expect(getCommonContent(PATTERN, [2])).toEqual({ hex: '#0000FF', stitch: 'top' });
    });

    it('should only give what all the cells have', () => {
        // The first two colors of the palette are the same.
        expect(getCommonContent(PATTERN, [0, 1])).toEqual({ hex: '#FF0000', stitch: undefined });
        expect(getCommonContent(PATTERN, [1, 2])).toEqual({ hex: undefined, stitch: 'top' });
        expect(getCommonContent(PATTERN, [0, 1, 2])).toEqual({ hex: undefined, stitch: undefined });
    });
});
