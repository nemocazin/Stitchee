import { describe, expect, it } from 'vitest';
import { Recoloring } from '../recoloring';
import type { Pattern } from '$lib/pattern/pattern';

/**
 * Creates a pattern without any cell.
 * @param colors The colors of its palette, as #RRGGBB.
 * @returns The pattern.
 */
function createPalette(...colors: string[]): Pattern {
    return {
        colorIndexes: new Uint16Array(),
        columns: 0,
        palette: colors.map(hex => ({ count: 1, hex })),
        rows: 0,
        shape: 'square',
        stitchCodes: new Uint8Array(),
    };
}

/**
 * Lists the colors of a pattern.
 * @param pattern The pattern.
 * @returns The colors, as #RRGGBB.
 */
function listColors(pattern: Pattern): string[] {
    return pattern.palette.map(({ hex }) => hex);
}

describe('Recoloring', () => {
    it('should apply the changed colors again, wherever they are in the new palette', () => {
        const recoloring = new Recoloring();
        expect(listColors(recoloring.apply(createPalette('#FF0000', '#0000FF')))).toEqual(['#FF0000', '#0000FF']);

        recoloring.save(createPalette('#00FF00', '#0000FF').palette);
        expect(listColors(recoloring.apply(createPalette('#0000FF', '#FF0000')))).toEqual(['#0000FF', '#00FF00']);

        // A color that is not changed again keeps its replacement.
        recoloring.save(createPalette('#0000FF', '#00FF00').palette);
        expect(listColors(recoloring.apply(createPalette('#FF0000')))).toEqual(['#00FF00']);
    });

    it('should ignore the colors of a blank pattern', () => {
        const recoloring = new Recoloring();
        recoloring.apply(createPalette('#FF0000'));
        recoloring.save(createPalette('#FF0000').palette);

        // A blank pattern is not created from any original color.
        recoloring.save(createPalette('#00FF00').palette);
        expect(listColors(recoloring.apply(createPalette('#FF0000')))).toEqual(['#FF0000']);
    });

    it('should forget the colors for another image', () => {
        const recoloring = new Recoloring();
        recoloring.apply(createPalette('#FF0000'));
        recoloring.save(createPalette('#00FF00').palette);
        recoloring.clear();
        expect(listColors(recoloring.apply(createPalette('#FF0000')))).toEqual(['#FF0000']);
    });
});
