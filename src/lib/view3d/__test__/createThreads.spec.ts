import { describe, expect, it } from 'vitest';
import { createThreadGeometry, getDetail } from '../createThreadGeometry';
import { groupThreads } from '../groupThreads';
import { STITCH_LINES } from '$lib/pattern/drawing/drawStitches';
import { EMPTY_CELL, getStitchCode, type Pattern } from '$lib/pattern/pattern';

const PATTERN: Pattern = {
    colorIndexes: Uint16Array.of(0, 1, 0, 1),
    columns: 2,
    palette: [
        { count: 1, hex: '#FF0000' },
        { count: 2, hex: '#0000FF' },
    ],
    rows: 2,
    shape: 'square',
    stitchCodes: Uint8Array.of(getStitchCode('cross'), getStitchCode('diagonalUp'), EMPTY_CELL, getStitchCode('cross')),
};

describe('groupThreads', () => {
    it('should place the threads of each cell, with their color', () => {
        const groups = groupThreads(PATTERN);
        const [down, up] = STITCH_LINES.cross;
        const values = groups.map(({ colors, kind, offsets }) => ({
            colors: Array.from(colors),
            isOver: kind.isOver,
            line: kind.line,
            offsets: Array.from(offsets),
        }));
        expect(values).toEqual([
            { colors: [1, 0, 0, 0, 0, 1], isOver: false, line: down, offsets: [-1, 1, 0, 0] },
            { colors: [1, 0, 0, 0, 0, 1], isOver: true, line: up, offsets: [-1, 1, 0, 0] },
            { colors: [0, 0, 1], isOver: false, line: up, offsets: [0, 1] },
        ]);
    });

    it('should not create anything for an empty pattern', () => {
        expect(groupThreads({ ...PATTERN, stitchCodes: new Uint8Array(4) })).toEqual([]);
    });
});

describe('createThreadGeometry', () => {
    it('should stay in the cell, with its ends in the fabric', () => {
        for (const line of Object.values(STITCH_LINES).flat()) {
            const geometry = createThreadGeometry({ isOver: false, line }, getDetail(1));
            geometry.computeBoundingBox();
            const { max, min } = geometry.boundingBox ?? {};
            expect(min?.x).toBeGreaterThan(-0.2);
            expect(max?.x).toBeLessThan(1.2);
            expect(min?.y).toBeGreaterThan(-1.2);
            expect(max?.y).toBeLessThan(0.2);
            expect(min?.z).toBeLessThan(0);
            expect(max?.z).toBeGreaterThan(0);
        }
    });

    it('should put a diagonal of the cross over the other one', () => {
        const [under = 0, over = 0] = groupThreads(PATTERN).map(({ kind }) => {
            const geometry = createThreadGeometry(kind, getDetail(1));
            geometry.computeBoundingBox();
            return geometry.boundingBox?.max.z ?? 0;
        });
        expect(over).toBeGreaterThan(under + 0.1);
    });

    it('should be simpler in a large pattern', () => {
        expect(getDetail(1_000_000).around).toBeLessThan(getDetail(100_000).around);
        expect(getDetail(100_000).around).toBeLessThan(getDetail(1000).around);
    });
});
