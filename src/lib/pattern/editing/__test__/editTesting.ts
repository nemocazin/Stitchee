import { expect } from 'vitest';
import { EMPTY_CELL, getStitchCode, type Pattern } from '../../pattern';
import { applyEdit, revertEdit, type PatternEdit } from '../patternEdit';

/** The code of a cross. */
export const CROSS = getStitchCode('cross');

/** Two red crosses, a blue one, then an empty cell. */
export const PATTERN: Pattern = {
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
export function applyAndCheck(edit: PatternEdit | undefined, original = PATTERN): Pattern {
    if (!edit) {
        return original;
    }
    const pattern = applyEdit(original, edit);
    expect(revertEdit(pattern, edit)).toEqual(original);
    return pattern;
}
