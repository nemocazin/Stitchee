import type { PatternSize } from '$lib/pattern/creation/patternSize';

/** Numbers of stitches per inch of the usual Aida fabrics. */
export const FABRIC_COUNTS = [11, 14, 16, 18, 20] as const;

/** Number of stitches per inch of a fabric. */
export type FabricCount = (typeof FABRIC_COUNTS)[number];

/** The most common fabric. */
export const DEFAULT_FABRIC_COUNT: FabricCount = 14;

/** Length of an inch, in centimeters. */
const INCH = 2.54;

/**
 * The size of a pattern once it is stitched, in centimeters.
 * @property height Its height.
 * @property width Its width.
 */
export type FinishedSize = {
    height: number;
    width: number;
};

/**
 * Computes the size of a pattern once it is stitched.
 * @param size The number of stitches on each side.
 * @param fabricCount The number of stitches per inch of the fabric.
 * @returns The size in centimeters, rounded to a millimeter.
 */
export function getFinishedSize({ columns, rows }: PatternSize, fabricCount: FabricCount): FinishedSize {
    return {
        height: Math.round((rows / fabricCount) * INCH * 10) / 10,
        width: Math.round((columns / fabricCount) * INCH * 10) / 10,
    };
}
