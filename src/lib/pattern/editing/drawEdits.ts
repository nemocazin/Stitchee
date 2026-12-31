import { createCellEdit, findOrAddColor } from './createCellEdit';
import { mirrorStitches, NO_MIRROR, type Mirror } from './mirrorStitches';
import type { PatternEdit } from './patternEdit';
import { isCellInside } from '../cellPosition';
import { EMPTY_CELL, getStitchCode, type Pattern, type Stitch } from '../pattern';

/**
 * Creates an edit that draws the same stitch in some cells, whether they are empty or not.
 * @param pattern The pattern to edit.
 * @param cells The positions of the cells. The ones outside of the fabric are ignored.
 * @param stitch The stitch to draw.
 * @param hex The color of the stitch, as #RRGGBB.
 * @param mirror The directions in which the stitches are also reflected. By default, they are not.
 * @returns The edit, or undefined if it would not change anything.
 */
export function createDrawEdit(
    pattern: Pattern,
    cells: number[],
    stitch: Stitch,
    hex: string,
    mirror: Mirror = NO_MIRROR,
): PatternEdit | undefined {
    const stitches = mirrorStitches(pattern, cells, stitch, mirror);
    const cellsInside = [...stitches.keys()].filter(cell => isCellInside(pattern, cell));
    const { colorIndex, palette } = findOrAddColor(pattern.palette, hex);
    return createCellEdit(pattern, cellsInside, palette, (_oldContent, cell) => ({
        colorIndex,
        stitchCode: getStitchCode(stitches.get(cell) ?? stitch),
    }));
}

/**
 * Creates an edit that changes the stitch of some cells.
 * @param pattern The pattern to edit.
 * @param cells The positions of the cells.
 * @param stitch The new stitch.
 * @returns The edit, or undefined if it would not change anything.
 */
export function createStitchEdit(pattern: Pattern, cells: number[], stitch: Stitch): PatternEdit | undefined {
    const stitchCode = getStitchCode(stitch);
    return createCellEdit(pattern, cells, pattern.palette, ({ colorIndex }) => ({ colorIndex, stitchCode }));
}

/**
 * Creates an edit that changes the color of some cells.
 * @param pattern The pattern to edit.
 * @param cells The positions of the cells.
 * @param hex The new color, as #RRGGBB.
 * @returns The edit, or undefined if it would not change anything.
 */
export function createCellColorEdit(pattern: Pattern, cells: number[], hex: string): PatternEdit | undefined {
    const { colorIndex, palette } = findOrAddColor(pattern.palette, hex);
    return createCellEdit(pattern, cells, palette, ({ stitchCode }) => ({ colorIndex, stitchCode }));
}

/**
 * Creates an edit that removes the stitches of some cells.
 * @param pattern The pattern to edit.
 * @param cells The positions of the cells.
 * @returns The edit, or undefined if the cells are already empty.
 */
export function createEraseEdit(pattern: Pattern, cells: number[]): PatternEdit | undefined {
    return createCellEdit(pattern, cells, pattern.palette, ({ colorIndex }) => ({
        colorIndex,
        stitchCode: EMPTY_CELL,
    }));
}
