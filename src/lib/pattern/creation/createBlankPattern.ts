import type { Pattern, PatternShape } from '../pattern';
import type { PatternSize } from './patternSize';

/**
 * Creates a pattern without any stitch, to draw on it.
 * @param size The number of cells on each side.
 * @param shape The shape of the pattern.
 * @returns The pattern.
 */
export function createBlankPattern({ columns, rows }: PatternSize, shape: PatternShape): Pattern {
    // Every cell is empty, since its code is zero.
    return {
        colorIndexes: new Uint16Array(columns * rows),
        columns,
        palette: [],
        rows,
        shape,
        stitchCodes: new Uint8Array(columns * rows),
    };
}
