import { STITCHES, type Pattern, type Stitch } from '../pattern';

/**
 * What several cells have in common.
 * @property hex Their color as #RRGGBB, or undefined if they have different ones.
 * @property stitch Their stitch, or undefined if they have different ones.
 */
export type CommonContent = {
    hex: string | undefined;
    stitch: Stitch | undefined;
};

/**
 * Finds the color and the stitch shared by some cells.
 * @param pattern The pattern that contains the cells.
 * @param cells The positions of the cells, which must not be empty.
 * @returns The color and the stitch that all the cells have.
 */
export function getCommonContent(pattern: Pattern, cells: number[]): CommonContent {
    const { colorIndexes, palette, stitchCodes } = pattern;
    const firstCell = cells[0] ?? 0;
    const stitchCode = stitchCodes[firstCell] ?? 0;
    const hex = palette[colorIndexes[firstCell] ?? 0]?.hex;

    // Several positions of the palette can have the same color.
    const isSameColor = palette.map(color => color.hex === hex);

    const content: CommonContent = { hex, stitch: STITCHES[stitchCode - 1] };
    if (cells.some(cell => isSameColor[colorIndexes[cell] ?? 0] !== true)) {
        content.hex = undefined;
    }
    if (cells.some(cell => stitchCodes[cell] !== stitchCode)) {
        content.stitch = undefined;
    }
    return content;
}
