import { createCellEdit, findOrAddColor } from './createCellEdit';
import type { PatternEdit } from './patternEdit';
import { isCellInside } from '../cellPosition';
import { EMPTY_CELL, getStitchCode, type Pattern, type Stitch } from '../pattern';

/**
 * Creates an edit that draws the same stitch in many cells, whether they are empty or not.
 * @param pattern The pattern to edit.
 * @param cells The positions of the cells. The ones outside of the fabric are ignored.
 * @param stitch The stitch to draw.
 * @param hex The color of the stitch, as #RRGGBB.
 * @returns The edit, or undefined if it would not change anything.
 */
function createSameStitchEdit(pattern: Pattern, cells: number[], stitch: Stitch, hex: string): PatternEdit | undefined {
    const cellsInside = cells.filter(cell => isCellInside(pattern, cell));
    const { colorIndex, palette } = findOrAddColor(pattern.palette, hex);
    const content = { colorIndex, stitchCode: getStitchCode(stitch) };
    return createCellEdit(pattern, cellsInside, palette, () => content);
}

/**
 * Creates an edit that draws the same stitch in all the cells of a color, wherever they are.
 * @param pattern The pattern to edit.
 * @param cell The position of a cell of this color. If it is empty, all the empty cells are filled.
 * @param stitch The stitch to draw.
 * @param hex The new color, as #RRGGBB.
 * @returns The edit, or undefined if it would not change anything.
 */
export function createColorFillEdit(
    pattern: Pattern,
    cell: number,
    stitch: Stitch,
    hex: string,
): PatternEdit | undefined {
    const { colorIndexes, stitchCodes } = pattern;
    const isEmpty = stitchCodes[cell] === EMPTY_CELL;
    const oldHex = pattern.palette[colorIndexes[cell] ?? 0]?.hex;

    // Several positions of the palette can have the same color.
    const isSameColor = pattern.palette.map(color => color.hex === oldHex);

    const cells: number[] = [];
    stitchCodes.forEach((otherCode, position) => {
        const isOtherEmpty = otherCode === EMPTY_CELL;
        if (isOtherEmpty === isEmpty && (isEmpty || isSameColor[colorIndexes[position] ?? 0] === true)) {
            cells.push(position);
        }
    });
    return createSameStitchEdit(pattern, cells, stitch, hex);
}

/**
 * Creates an edit that draws the same stitch in all the cells, whether they are empty or not.
 * @param pattern The pattern to edit.
 * @param stitch The stitch to draw.
 * @param hex The color of the stitch, as #RRGGBB.
 * @returns The edit, or undefined if it would not change anything.
 */
export function createFillEdit(pattern: Pattern, stitch: Stitch, hex: string): PatternEdit | undefined {
    return createSameStitchEdit(pattern, [...pattern.stitchCodes.keys()], stitch, hex);
}
