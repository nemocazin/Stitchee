import { getSquaredDistance, toHex, toOklab, type OklabColor } from './color';
import type { PatternColor } from '../pattern';
import { VALUES_PER_PIXEL } from './pixels';

/**
 * Shades closer than this always become a single color, even if the pattern is allowed to have more colors.
 * This is a distance in the OKLab color space, where black and white are 1 apart.
 */
const MIN_COLOR_DISTANCE = 0.05;

/** Number of colors that can be written as 0xRRGGBB. */
const RGB_COLOR_COUNT = 2 ** 24;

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
 * The colors of an image, once there are few enough.
 * @property colorIndexes The position in the palette of the color of each pixel. It is 0 for a transparent pixel.
 * @property palette The remaining colors, from the most to the least used.
 */
type ReducedColors = {
    colorIndexes: Uint16Array;
    palette: PatternColor[];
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
 * Associates each color of an image with the closest color of a palette.
 * @param colors The colors of the image.
 * @param palette The colors to use. Their counts are updated, then they are sorted from the most to the least used.
 * @param colorTable A table with one entry per RGB color. The position in the palette is written for each color.
 */
function applyPalette(colors: ImageColor[], palette: ImageColor[], colorTable: Uint32Array): void {
    for (const color of palette) {
        color.count = 0;
    }

    // The final order depends on the counts, so the positions are only known after this step.
    const closestColors = colors.map(color => {
        const closest = findClosestColor(palette, color);
        if (closest.color) {
            closest.color.count += color.count;
        }
        return closest.color;
    });
    palette.sort((first, second) => second.count - first.count);

    const positions = new Map(palette.map((color, position) => [color, position]));
    for (const [index, { rgb }] of colors.entries()) {
        const closestColor = closestColors[index];
        if (closestColor) {
            colorTable[rgb] = positions.get(closestColor) ?? 0;
        }
    }
}

/**
 * Reduces the number of colors of an image by merging the ones that look alike, ignoring transparent pixels.
 * @param data The RGBA values of the image.
 * @param maxColors The maximum number of colors to keep, at least 1.
 * @returns The remaining colors, and the one of each pixel.
 */
export function reduceColors(data: Uint8ClampedArray, maxColors: number): ReducedColors {
    sharedColorTable ??= new Uint32Array(RGB_COLOR_COUNT);

    // Choose the colors to keep.
    const colors = listColors(data, sharedColorTable);
    const palette = createPalette(colors);
    limitPalette(palette, maxColors);
    applyPalette(colors, palette, sharedColorTable);

    // Find the color of each pixel.
    const colorIndexes = new Uint16Array(data.length / VALUES_PER_PIXEL);
    for (let pixel = 0; pixel < colorIndexes.length; pixel += 1) {
        const rgb = readPixel(data, pixel * VALUES_PER_PIXEL);
        if (rgb !== undefined) {
            colorIndexes[pixel] = sharedColorTable[rgb] ?? 0;
        }
    }

    // Clean the table for the next use.
    for (const { rgb } of colors) {
        sharedColorTable[rgb] = 0;
    }

    return { colorIndexes, palette: palette.map(({ count, rgb }) => ({ count, hex: toHex(rgb) })) };
}
