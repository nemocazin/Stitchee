import { describe, expect, it } from 'vitest';
import { applyAndCheck, CROSS, PATTERN } from './editTesting';
import { getStitchCode, type Pattern } from '../../pattern';
import { createPasteEdit } from '../pasteEdit';
import { copyStitches } from '../stitchClip';

describe('pasteEdit', () => {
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
});
