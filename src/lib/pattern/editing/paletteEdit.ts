import type { PatternEdit } from './patternEdit';
import type { Pattern } from '../pattern';

/**
 * Creates an edit that changes a color of the palette, and so all the cells that use it.
 * @details Colors keep their position in the palette, even if two of them become the same.
 * They are then a single color for the user, so all the positions that have this color are changed together.
 * @param pattern The pattern to edit.
 * @param index The position of the color in the palette.
 * @param hex The new color, as #RRGGBB.
 * @returns The edit, or undefined if it would not change anything.
 */
export function createPaletteEdit(pattern: Pattern, index: number, hex: string): PatternEdit | undefined {
    const oldHex = pattern.palette[index]?.hex;
    if (oldHex === undefined || oldHex === hex) {
        return undefined;
    }

    const newPalette = pattern.palette.map(color => {
        if (color.hex === oldHex) {
            return { ...color, hex };
        }
        return color;
    });
    return { cells: [], newPalette, oldPalette: pattern.palette };
}
