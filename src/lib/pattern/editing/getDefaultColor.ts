import type { PatternColor } from '../pattern';
import { getSquaredDistance, parseHex, toOklab } from '$lib/color/color';

/** Color of the fabric, on which white stitches cannot be seen. */
const WHITE = toOklab(0xffffff);

/** Colors closer to white than this are not chosen. Black and white are 1 apart. */
const MIN_DISTANCE = 0.15;

/**
 * Chooses the color of the pencil until the user picks one.
 * @param palette The colors of the pattern.
 * @returns The most used color that can be seen on the fabric, or black if there is none.
 */
export function getDefaultColor(palette: PatternColor[]): string {
    let defaultColor: PatternColor = { count: 0, hex: '#000000' };
    for (const color of palette) {
        const isVisible = getSquaredDistance(toOklab(parseHex(color.hex) ?? 0), WHITE) >= MIN_DISTANCE ** 2;
        if (isVisible && color.count > defaultColor.count) {
            defaultColor = color;
        }
    }
    return defaultColor.hex;
}
