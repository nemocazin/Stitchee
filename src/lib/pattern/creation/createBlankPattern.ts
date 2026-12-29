import type { Pattern, PatternShape } from '../pattern';

/**
 * Creates a pattern without any stitch, to draw on it.
 * @param size The number of stitches on each side.
 * @param shape The shape of the pattern.
 * @returns The pattern.
 */
export function createBlankPattern(size: number, shape: PatternShape): Pattern {
    // Every cell is empty, since its code is zero.
    return {
        colorIndexes: new Uint16Array(size * size),
        columns: size,
        palette: [],
        rows: size,
        shape,
        stitchCodes: new Uint8Array(size * size),
    };
}
