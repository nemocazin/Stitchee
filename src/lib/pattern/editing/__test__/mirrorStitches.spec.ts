import { describe, expect, it } from 'vitest';
import { STITCHES } from '../../pattern';
import { mirrorStitches, NO_MIRROR } from '../mirrorStitches';

/** The cells of this pattern go from 0 to 14, and the one in the middle is 7. */
const SIZE = { columns: 5, rows: 3 };

const HORIZONTAL = { isHorizontal: true, isVertical: false };
const VERTICAL = { isHorizontal: false, isVertical: true };
const BOTH = { isHorizontal: true, isVertical: true };

describe('mirrorStitches', () => {
    it('should only keep the drawn cells without any mirror', () => {
        expect([...mirrorStitches(SIZE, [0, 6], 'left', NO_MIRROR)]).toEqual([
            [0, 'left'],
            [6, 'left'],
        ]);
    });

    it('should reflect the cells and their stitches', () => {
        expect(mirrorStitches(SIZE, [0], 'topLeft', HORIZONTAL)).toEqual(
            new Map([
                [0, 'topLeft'],
                [4, 'topRight'],
            ]),
        );
        expect(mirrorStitches(SIZE, [0], 'topLeft', VERTICAL)).toEqual(
            new Map([
                [0, 'topLeft'],
                [10, 'bottomLeft'],
            ]),
        );
        expect(mirrorStitches(SIZE, [0], 'topLeft', BOTH)).toEqual(
            new Map([
                [0, 'topLeft'],
                [4, 'topRight'],
                [10, 'bottomLeft'],
                [14, 'bottomRight'],
            ]),
        );
    });

    it('should keep the original stitch in the middle', () => {
        expect(mirrorStitches(SIZE, [7], 'diagonalUp', BOTH)).toEqual(new Map([[7, 'diagonalUp']]));
    });

    it('should stay symmetrical when both sides are drawn', () => {
        expect(mirrorStitches(SIZE, [0, 4], 'left', HORIZONTAL)).toEqual(
            new Map([
                [0, 'right'],
                [4, 'left'],
            ]),
        );
    });

    it('should give the original stitch back when it is reflected twice', () => {
        for (const mirror of [HORIZONTAL, VERTICAL, BOTH]) {
            for (const stitch of STITCHES) {
                const [reflection = 0] = mirrorStitches(SIZE, [0], stitch, mirror).keys();
                const reflectedStitch = mirrorStitches(SIZE, [0], stitch, mirror).get(reflection) ?? stitch;
                expect(mirrorStitches(SIZE, [reflection], reflectedStitch, mirror).get(0)).toBe(stitch);
            }
        }
    });
});
