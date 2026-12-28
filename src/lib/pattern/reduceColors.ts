import type { PatternColor } from './pattern';

/**
 * Shades closer than this always become a single color, even if the pattern is allowed to have more colors.
 * This is a distance in the OKLab color space, where black and white are 1 apart.
 */
const MIN_COLOR_DISTANCE = 0.05;

/** Number of values of a pixel in an image: red, green, blue and alpha. */
const VALUES_PER_PIXEL = 4;

/** Number of colors that can be written as 0xRRGGBB. */
const RGB_COLOR_COUNT = 2 ** 24;

/**
 * A color in the OKLab color space.
 * @property a The position between green and red.
 * @property b The position between blue and yellow.
 * @property lightness The lightness, from 0 for black to 1 for white.
 */
type OklabColor = {
    a: number;
    b: number;
    lightness: number;
};

/**
 * A color of an image, with its OKLab coordinates.
 * @property count The number of pixels of this color.
 * @property rgb The color, as 0xRRGGBB.
 */
type ImageColor = OklabColor & {
    count: number;
    rgb: number;
};

/**
 * The color of a palette that is the closest to another color.
 * @property color The closest color, or undefined if the palette is empty.
 * @property squaredDistance The square of the distance between the two colors.
 */
type ClosestColor = {
    color: ImageColor | undefined;
    squaredDistance: number;
};

// One entry per RGB color. It is reused, since a new table for each pattern would cost 64 MB each time.
let sharedColorTable: Uint32Array | undefined;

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
function toOklab(rgb: number): OklabColor {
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
function toHex(rgb: number): string {
    return `#${rgb.toString(16).padStart(6, '0').toUpperCase()}`;
}

/**
 * Computes how different two colors look.
 * @details The square root is skipped because it is slow and not needed to compare distances.
 * @param first The first color.
 * @param second The second color.
 * @returns The square of the distance between the two colors.
 */
function getSquaredDistance(first: OklabColor, second: OklabColor): number {
    return (first.lightness - second.lightness) ** 2 + (first.a - second.a) ** 2 + (first.b - second.b) ** 2;
}

/**
 * Finds the color of a palette that looks the most like another color.
 * @param palette The colors to search.
 * @param target The color to compare them to.
 * @returns The closest color and its distance.
 */
function findClosestColor(palette: ImageColor[], target: OklabColor): ClosestColor {
    let closestColor: ImageColor | undefined;
    let minSquaredDistance = Infinity;
    for (const color of palette) {
        const squaredDistance = getSquaredDistance(color, target);
        if (squaredDistance < minSquaredDistance) {
            minSquaredDistance = squaredDistance;
            closestColor = color;
        }
    }
    return { color: closestColor, squaredDistance: minSquaredDistance };
}

/**
 * Finds the two colors of a palette that look the most alike.
 * @param palette The colors to search.
 * @returns The two colors, or undefined if the palette has less than two colors.
 */
function findClosestPair(palette: ImageColor[]): [ImageColor, ImageColor] | undefined {
    let closestPair: [ImageColor, ImageColor] | undefined;
    let minSquaredDistance = Infinity;
    for (const [index, first] of palette.entries()) {
        for (const second of palette.slice(index + 1)) {
            const squaredDistance = getSquaredDistance(first, second);
            if (squaredDistance < minSquaredDistance) {
                minSquaredDistance = squaredDistance;
                closestPair = [first, second];
            }
        }
    }
    return closestPair;
}

/**
 * Reads the color of a pixel.
 * @param data The RGBA values of the image.
 * @param index The position of the first value of the pixel.
 * @returns The color, as 0xRRGGBB, or undefined if the pixel is transparent.
 */
function readPixel(data: Uint8ClampedArray, index: number): number | undefined {
    if (data[index + 3] === 0) {
        return undefined;
    }
    return ((data[index] ?? 0) << 16) | ((data[index + 1] ?? 0) << 8) | (data[index + 2] ?? 0);
}

/**
 * Lists the colors of an image.
 * @param data The RGBA values of the image.
 * @param colorTable A table filled with zeros, with one entry per RGB color. It is filled with zeros again at the end.
 * @returns The colors, from the most to the least used.
 */
function listColors(data: Uint8ClampedArray, colorTable: Uint32Array): ImageColor[] {
    // Count the pixels of each color.
    const rgbColors: number[] = [];
    for (let index = 0; index < data.length; index += VALUES_PER_PIXEL) {
        const rgb = readPixel(data, index);
        if (rgb !== undefined) {
            const count = colorTable[rgb] ?? 0;
            if (count === 0) {
                rgbColors.push(rgb);
            }
            colorTable[rgb] = count + 1;
        }
    }

    // Read the counts, and clean the table for the next use.
    const colors = rgbColors.map(rgb => {
        const count = colorTable[rgb] ?? 0;
        colorTable[rgb] = 0;
        const { a, b, lightness } = toOklab(rgb);
        return { a, b, count, lightness, rgb };
    });

    // When two colors are used as much, sort them by value so that the order is always the same.
    return colors.sort((first, second) => second.count - first.count || first.rgb - second.rgb);
}

/**
 * Creates a palette in which no colors are too similar.
 * @param colors The colors to choose from, from the most to the least used.
 * @returns The most used colors that differ enough from each other.
 */
function createPalette(colors: ImageColor[]): ImageColor[] {
    const palette: ImageColor[] = [];
    for (const color of colors) {
        const closest = findClosestColor(palette, color);
        if (closest.color && closest.squaredDistance < MIN_COLOR_DISTANCE ** 2) {
            closest.color.count += color.count;
        } else {
            palette.push({ ...color });
        }
    }
    return palette;
}

/**
 * Merges the two closest colors of a palette until there are few enough. The most used color of the two is kept.
 * @details Removing the least used colors instead would erase small but important details, such as eyes.
 * @param palette The palette to reduce, which is modified.
 * @param maxColors The maximum number of colors to keep.
 */
function limitPalette(palette: ImageColor[], maxColors: number): void {
    while (palette.length > maxColors) {
        const closestPair = findClosestPair(palette);
        if (!closestPair) {
            return;
        }

        let [kept, removed] = closestPair;
        if (kept.count < removed.count) {
            [kept, removed] = [removed, kept];
        }
        kept.count += removed.count;
        palette.splice(palette.indexOf(removed), 1);
    }
}

/**
 * Replaces each color of an image by the closest color of a palette.
 * @param data The RGBA values of the image, which are modified.
 * @param colors The colors of the image.
 * @param palette The colors to use. Their counts are updated.
 * @param colorTable A table with one entry per RGB color. It is filled with zeros again at the end.
 */
function applyPalette(
    data: Uint8ClampedArray,
    colors: ImageColor[],
    palette: ImageColor[],
    colorTable: Uint32Array,
): void {
    for (const color of palette) {
        color.count = 0;
    }

    // Associate each color of the image with a color of the palette.
    for (const color of colors) {
        const closest = findClosestColor(palette, color);
        if (closest.color) {
            closest.color.count += color.count;
            colorTable[color.rgb] = closest.color.rgb;
        }
    }

    // Replace the pixels.
    for (let index = 0; index < data.length; index += VALUES_PER_PIXEL) {
        const rgb = readPixel(data, index);
        if (rgb !== undefined) {
            const newRgb = colorTable[rgb] ?? 0;
            data[index] = newRgb >> 16;
            data[index + 1] = (newRgb >> 8) & 0xff;
            data[index + 2] = newRgb & 0xff;
        }
    }

    // Clean the table for the next use.
    for (const { rgb } of colors) {
        colorTable[rgb] = 0;
    }
}

/**
 * Reduces the number of colors of an image by merging the ones that look alike, ignoring transparent pixels.
 * @param data The RGBA values of the image, which are modified.
 * @param maxColors The maximum number of colors to keep, at least 1.
 * @returns The remaining colors, from the most to the least used.
 */
export function reduceColors(data: Uint8ClampedArray, maxColors: number): PatternColor[] {
    sharedColorTable ??= new Uint32Array(RGB_COLOR_COUNT);

    // Choose the colors to keep.
    const colors = listColors(data, sharedColorTable);
    const palette = createPalette(colors);
    limitPalette(palette, maxColors);

    applyPalette(data, colors, palette, sharedColorTable);

    return palette
        .sort((first, second) => second.count - first.count)
        .map(({ count, rgb }) => ({ count, hex: toHex(rgb) }));
}
