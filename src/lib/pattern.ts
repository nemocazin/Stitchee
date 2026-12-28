export type PatternShape = 'circle' | 'square';

export interface ThreadColor {
    /** DMC reference of the thread. */
    code: string;
    name: string;
    hex: string;
}

export interface Pattern {
    /** Number of stitches on each side of the pattern. */
    size: number;
    palette: ThreadColor[];
    /** Palette index of each stitch, row by row. `null` means there is no stitch. */
    stitches: (number | null)[];
}

/**
 * Counts how many stitches use each color of the palette.
 * @param pattern The pattern to inspect.
 * @returns The number of stitches of each color, in the order of the palette.
 */
export function countStitches(pattern: Pattern): number[] {
    const counts = pattern.palette.map(() => 0);
    for (const index of pattern.stitches) {
        if (index !== null) {
            counts[index] = (counts[index] ?? 0) + 1;
        }
    }
    return counts;
}
