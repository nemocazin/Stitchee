import type { Pattern } from '../pattern';
import { getSquaredDistance, MIN_COLOR_DISTANCE, parseHex, toOklab } from '$lib/color/color';

/**
 * Finds the new color of an original color.
 * @details The original colors vary slightly with the settings of the pattern, so the closest shade is also accepted.
 * @param hex The original color, as #RRGGBB.
 * @param newColors The new colors, by original color.
 * @returns The new color, or the original one if it has not been changed.
 */
function findNewColor(hex: string, newColors: ReadonlyMap<string, string>): string {
    const color = toOklab(parseHex(hex) ?? 0);
    let closestColor = hex;
    let minSquaredDistance = MIN_COLOR_DISTANCE ** 2;
    for (const [originalHex, newHex] of newColors) {
        const squaredDistance = getSquaredDistance(color, toOklab(parseHex(originalHex) ?? 0));
        if (squaredDistance < minSquaredDistance) {
            minSquaredDistance = squaredDistance;
            closestColor = newHex;
        }
    }
    return closestColor;
}

/**
 * Replaces colors of a pattern.
 * @details Colors keep their position in the palette, even if two of them become the same.
 * This way, they can still be changed separately.
 * @param pattern The original pattern, which is not modified.
 * @param newColors The new colors, by original color. They are all written as #RRGGBB.
 * @returns The pattern with its new colors.
 */
export function recolorPattern(pattern: Pattern, newColors: ReadonlyMap<string, string>): Pattern {
    const palette = pattern.palette.map(({ count, hex }) => ({ count, hex: findNewColor(hex, newColors) }));
    return { ...pattern, palette };
}
