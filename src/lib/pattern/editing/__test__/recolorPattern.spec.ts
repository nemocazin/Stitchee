import { describe, expect, it } from 'vitest';
import type { Pattern } from '../../pattern';
import { recolorPattern } from '../recolorPattern';

/**
 * Creates a pattern with one cell of each color.
 * @param hexColors The colors, as #RRGGBB.
 * @returns The pattern.
 */
function createPattern(...hexColors: string[]): Pattern {
    return {
        colorIndexes: Uint16Array.from(hexColors.keys()),
        columns: hexColors.length,
        palette: hexColors.map(hex => ({ count: 1, hex })),
        rows: 1,
        shape: 'square',
        stitchCodes: new Uint8Array(hexColors.length).fill(1),
    };
}

/**
 * Lists the colors of a pattern.
 * @param pattern The pattern to read.
 * @returns The colors, in the order of the palette.
 */
function listColors(pattern: Pattern): string[] {
    return pattern.palette.map(({ hex }) => hex);
}

describe('recolorPattern', () => {
    it('should only replace the changed colors, without modifying the original pattern', () => {
        const pattern = createPattern('#FF0000', '#0000FF');
        const newPattern = recolorPattern(pattern, new Map([['#FF0000', '#00FF00']]));

        expect(listColors(newPattern)).toEqual(['#00FF00', '#0000FF']);
        expect(listColors(pattern)).toEqual(['#FF0000', '#0000FF']);
    });

    it('should recognize a color that is slightly different', () => {
        const newColors = new Map([
            ['#F00808', '#00FF00'],
            ['#FF0000', '#FFFFFF'],
        ]);

        expect(listColors(recolorPattern(createPattern('#FE0000'), newColors))).toEqual(['#FFFFFF']);
    });

    it('should keep two colors that become the same', () => {
        const pattern = createPattern('#FF0000', '#0000FF');

        expect(listColors(recolorPattern(pattern, new Map([['#FF0000', '#0000FF']])))).toEqual(['#0000FF', '#0000FF']);
    });
});
