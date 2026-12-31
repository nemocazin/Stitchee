import { describe, expect, it } from 'vitest';
import { applyAndCheck, PATTERN } from './editTesting';
import { createPaletteEdit } from '../paletteEdit';

describe('paletteEdit', () => {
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
});
