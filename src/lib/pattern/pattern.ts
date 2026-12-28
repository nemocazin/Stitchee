/** Shape of the fabric. */
export type PatternShape = 'circle' | 'square';

/** How a pattern is displayed: with full squares, or with the stitches to make. */
export type DisplayMode = 'pixels' | 'stitches';

/** Every stitch that can be made in a cell. From left to right, a diagonal goes either down or up. */
export const STITCHES = [
    'cross',
    'diagonalDown',
    'diagonalUp',
    'top',
    'right',
    'bottom',
    'left',
    'topLeft',
    'topRight',
    'bottomRight',
    'bottomLeft',
] as const;

/** Stitch to make in a cell. */
export type Stitch = (typeof STITCHES)[number];

/** Code of a cell without any stitch. */
export const EMPTY_CELL = 0;

/**
 * A color of a pattern.
 * @property count The number of stitches of this color.
 * @property hex The color, as #RRGGBB.
 */
export type PatternColor = {
    count: number;
    hex: string;
};

/**
 * A cross stitch pattern. Its cells are listed row by row, from the top left corner.
 * @property colorIndexes The position in the palette of the color of each cell. It has no meaning for an empty cell.
 * @property columns The number of cells in a row.
 * @property palette Every color of the pattern, from the most to the least used.
 * @property rows The number of cells in a column.
 * @property shape The shape of the fabric.
 * @property stitchCodes The code of the stitch of each cell, or `EMPTY_CELL`.
 */
export type Pattern = {
    colorIndexes: Uint16Array;
    columns: number;
    palette: PatternColor[];
    rows: number;
    shape: PatternShape;
    stitchCodes: Uint8Array;
};

/**
 * Gives the number that represents a stitch in a pattern.
 * @param stitch The stitch.
 * @returns The code, which is never the one of an empty cell.
 */
export function getStitchCode(stitch: Stitch): number {
    return STITCHES.indexOf(stitch) + 1;
}

/**
 * Checks if a whole stitch, including its corners, is inside of the fabric.
 * @param shape The shape of the fabric.
 * @param column The column of the stitch.
 * @param row The row of the stitch.
 * @param columns The number of cells in a row. A circle has as many rows.
 * @returns True if no part of the stitch is outside of the fabric.
 */
export function isInsideShape(shape: PatternShape, column: number, row: number, columns: number): boolean {
    if (shape !== 'circle') {
        return true;
    }

    // Distance between the center of the circle and the farthest corner of the stitch.
    const radius = columns / 2;
    const farthestX = Math.abs(column + 0.5 - radius) + 0.5;
    const farthestY = Math.abs(row + 0.5 - radius) + 0.5;

    return farthestX ** 2 + farthestY ** 2 <= radius ** 2;
}
