/**
 * Shades closer than this look like a single color.
 * This is a distance in the OKLab color space, where black and white are 1 apart.
 */
export const MIN_COLOR_DISTANCE = 0.05;

/** Colors lighter than this are a light background, on which black is easier to read than white. */
const MIN_LIGHT_COLOR = 0.62;

/**
 * A color in the OKLab color space.
 * @property a The position between green and red.
 * @property b The position between blue and yellow.
 * @property lightness The lightness, from 0 for black to 1 for white.
 */
export type OklabColor = {
    a: number;
    b: number;
    lightness: number;
};

/**
 * Converts a channel of an sRGB color to linear light.
 * @param channel The value of the channel, from 0 to 255.
 * @returns The linear value, from 0 to 1.
 */
function toLinearLight(channel: number): number {
    const value = channel / 255;
    if (value <= 0.04045) {
        return value / 12.92;
    }
    return ((value + 0.055) / 1.055) ** 2.4;
}

/**
 * Converts a color to OKLab, where the distance between two colors matches how different they look.
 * @details The formula comes from https://bottosson.github.io/posts/oklab
 * @param rgb The color, as 0xRRGGBB.
 * @returns The color, in OKLab.
 */
export function toOklab(rgb: number): OklabColor {
    const red = toLinearLight(rgb >> 16);
    const green = toLinearLight((rgb >> 8) & 0xff);
    const blue = toLinearLight(rgb & 0xff);

    // Response of the three types of cones of the eye.
    const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
    const medium = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
    const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);

    return {
        a: 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short,
        b: 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short,
        lightness: 0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short,
    };
}

/**
 * Converts a color to its hexadecimal notation.
 * @param rgb The color, as 0xRRGGBB.
 * @returns The color, as #RRGGBB.
 */
export function toHex(rgb: number): string {
    return `#${rgb.toString(16).padStart(6, '0').toUpperCase()}`;
}

/**
 * Reads a color written in hexadecimal notation.
 * @param text The text to read, as #RRGGBB. The # is optional.
 * @returns The color, as 0xRRGGBB, or undefined if the text is not a color.
 */
export function parseHex(text: string): number | undefined {
    const hex = text.trim();
    if (!/^#?[0-9a-f]{6}$/i.test(hex)) {
        return undefined;
    }
    return Number.parseInt(hex.replace('#', ''), 16);
}

/**
 * Chooses the color of a symbol that is drawn on another color.
 * @param hex The color of the background, as #RRGGBB.
 * @returns Black on a light color, or white on a dark one.
 */
export function getContrastColor(hex: string): string {
    if (toOklab(parseHex(hex) ?? 0).lightness > MIN_LIGHT_COLOR) {
        return '#000000';
    }
    return '#FFFFFF';
}

/**
 * Computes how different two colors look.
 * @details The square root is skipped because it is slow and not needed to compare distances.
 * @param first The first color.
 * @param second The second color.
 * @returns The square of the distance between the two colors.
 */
export function getSquaredDistance(first: OklabColor, second: OklabColor): number {
    return (first.lightness - second.lightness) ** 2 + (first.a - second.a) ** 2 + (first.b - second.b) ** 2;
}
