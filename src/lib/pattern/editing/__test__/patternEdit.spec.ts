import { describe, expect, it } from 'vitest';
import { PATTERN } from './editTesting';
import { createCellColorEdit, createEraseEdit, createStitchEdit } from '../drawEdits';
import { createFillEdit } from '../fillEdits';
import { createPaletteEdit } from '../paletteEdit';
import { hasCellChanges } from '../patternEdit';

describe('patternEdit', () => {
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
