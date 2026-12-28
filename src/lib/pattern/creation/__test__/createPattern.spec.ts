import { describe, expect, it } from 'vitest';
import { createPattern, getDefaultResolution } from '../createPattern';
import { EMPTY_CELL, STITCHES, type Pattern, type PatternShape, type Stitch } from '../../pattern';

/** RGBA values of a pixel, from 0 to 255. */
type Pixel = [red: number, green: number, blue: number, alpha: number];

const RED: Pixel = [255, 0, 0, 255];
const GREEN: Pixel = [0, 128, 0, 255];
const BLUE: Pixel = [0, 0, 255, 255];
const CLEAR: Pixel = [0, 0, 0, 0];
const BLACK: Pixel = [0, 0, 0, 255];
const WHITE: Pixel = [255, 255, 255, 255];
const ORANGE: Pixel = [255, 90, 0, 255];
const ALMOST_RED: Pixel = [245, 10, 10, 255];

/**
 * Creates an image.
 * @param width The width of the image.
 * @param height The height of the image.
 * @param getPixel Gives the color of each pixel from its position.
 * @returns The image.
 */
async function createImage(
    width: number,
    height: number,
    getPixel: (x: number, y: number) => Pixel,
): Promise<ImageBitmap> {
    const pixels = Array.from({ length: width * height }, (_, index) =>
        getPixel(index % width, Math.floor(index / width)),
    );
    return await createImageBitmap(new ImageData(new Uint8ClampedArray(pixels.flat()), width, height));
}

/**
 * Creates an image with a single row, from left to right.
 * @param segments The color and the width of each part of the row.
 * @returns The image.
 */
async function createRow(...segments: [color: Pixel, width: number][]): Promise<ImageBitmap> {
    const pixels = segments.flatMap(([color, width]) => Array.from({ length: width }, () => color));
    return await createImage(pixels.length, 1, x => pixels[x] ?? CLEAR);
}

/**
 * Creates a pattern, and fails the test if it returns an error.
 * @param image The image to convert.
 * @param resolution The resolution of the pattern.
 * @param shape The shape of the pattern.
 * @param maxColors The maximum number of colors.
 * @returns The pattern.
 */
function create(image: ImageBitmap, resolution: number, shape: PatternShape, maxColors = 60): Pattern {
    return createPattern(image, resolution, shape, maxColors)._unsafeUnwrap();
}

/**
 * Converts a pixel to the notation used by the patterns.
 * @param pixel The pixel to convert.
 * @returns The color, as #RRGGBB.
 */
function toHex([red, green, blue]: Pixel): string {
    const channels = [red, green, blue].map(channel => channel.toString(16).padStart(2, '0'));
    return `#${channels.join('').toUpperCase()}`;
}

/**
 * Lists the colors of the cells of a pattern.
 * @param pattern The pattern to read.
 * @returns The color of each cell, or undefined for an empty cell.
 */
function listColors({ colorIndexes, palette, stitchCodes }: Pattern): (string | undefined)[] {
    return Array.from(colorIndexes, (colorIndex, cell) => {
        if (stitchCodes[cell] === EMPTY_CELL) {
            return undefined;
        }
        return palette[colorIndex]?.hex;
    });
}

/**
 * Lists the stitches of the cells of a pattern.
 * @param pattern The pattern to read.
 * @returns The stitch of each cell, or undefined for an empty cell.
 */
function listStitches({ stitchCodes }: Pattern): (Stitch | undefined)[] {
    return Array.from(stitchCodes, code => STITCHES[code - 1]);
}

describe('createPattern', () => {
    it('should keep every pixel at 100%', async () => {
        const getPixel = (x: number, y: number) => [RED, BLUE, GREEN][(x * y) % 3] ?? CLEAR;
        const image = await createImage(12, 8, getPixel);
        const pattern = create(image, 100, 'square');

        expect(pattern).toMatchObject({ columns: 12, rows: 8 });
        const expected = Array.from({ length: 96 }, (_, cell) => toHex(getPixel(cell % 12, Math.floor(cell / 12))));
        expect(listColors(pattern)).toEqual(expected);
    });

    it('should reduce both sides below 100%', async () => {
        const image = await createImage(200, 100, () => RED);

        expect(create(image, 25, 'square')).toMatchObject({
            columns: 50,
            rows: 25,
            palette: [{ count: 1250, hex: '#FF0000' }],
        });
        expect(create(image, 0, 'square')).toMatchObject({ columns: 1, rows: 1 });
    });

    it('should blend the pixels that a stitch replaces', async () => {
        // A checkerboard of black and white pixels must become gray.
        const image = await createImage(800, 800, (x, y) => [BLACK, WHITE][(x + y) % 2] ?? CLEAR);
        const pattern = create(image, 5, 'square');

        const reds = listColors(pattern).map(hex => Number.parseInt(hex?.slice(1, 3) ?? '', 16));
        expect(Math.min(...reds)).toBeGreaterThan(110);
        expect(Math.max(...reds)).toBeLessThan(145);
    });

    it('should sort the colors and ignore transparent pixels', async () => {
        const image = await createRow([CLEAR, 1], [BLUE, 1], [RED, 2]);

        expect(create(image, 100, 'square')).toMatchObject({
            palette: [
                { count: 2, hex: '#FF0000' },
                { count: 1, hex: '#0000FF' },
            ],
        });
        // The counts must not leak from one pattern to the next.
        expect(create(image, 100, 'square').palette[0]?.count).toBe(2);
    });

    it('should give a stitch to each cell', async () => {
        // An empty cell, then a triangle, then a full cell.
        const image = await createImage(24, 8, (x, y) => {
            if (x >= 16 || (x >= 8 && x - 8 <= y)) {
                return RED;
            }
            return CLEAR;
        });
        const pattern = create(image, 12.5, 'square');

        expect(listStitches(pattern)).toEqual([undefined, 'diagonalDown', 'cross']);
        expect(listColors(pattern)).toEqual([undefined, '#FF0000', '#FF0000']);
    });

    it('should leave a cell empty when its shape is too small', async () => {
        const image = await createImage(8, 8, (x, y) => [CLEAR, RED][Number(x + y < 2)] ?? CLEAR);

        expect(listStitches(create(image, 12.5, 'square'))).toEqual([undefined]);
    });

    it('should merge the shades that look alike into the most used one', async () => {
        const image = await createRow([RED, 5], [ALMOST_RED, 3], [BLUE, 2]);
        const pattern = create(image, 100, 'square');

        expect(pattern.palette).toEqual([
            { count: 8, hex: '#FF0000' },
            { count: 2, hex: '#0000FF' },
        ]);
        expect(listColors(pattern)[5]).toBe('#FF0000');
    });

    it('should keep the center disc of the image for a circle', async () => {
        const image = await createImage(30, 10, x => [BLUE, RED, BLUE][Math.floor(x / 10)] ?? CLEAR);
        const pattern = create(image, 100, 'circle');

        expect(pattern).toMatchObject({ columns: 10, rows: 10 });
        expect(pattern.palette).toEqual([{ count: 60, hex: '#FF0000' }]);
    });

    it('should merge the closest colors first when there are too many', async () => {
        // Orange is closer to red than blue is, and blue must stay even though it is the least used color.
        const image = await createRow([RED, 5], [ORANGE, 4], [BLUE, 1]);

        expect(create(image, 100, 'square', 3).palette).toHaveLength(3);
        expect(create(image, 100, 'square', 2).palette).toEqual([
            { count: 9, hex: '#FF0000' },
            { count: 1, hex: '#0000FF' },
        ]);
    });

    it('should never have more colors than the maximum', async () => {
        const image = await createImage(64, 64, (x, y) => [x * 4, y * 4, (x * y) % 256, 255]);

        for (const maxColors of [2, 10, 40]) {
            const pattern = create(image, 100, 'square', maxColors);
            expect(pattern.palette).toHaveLength(maxColors);
            expect(pattern.palette.reduce((total, { count }) => total + count, 0)).toBe(64 * 64);
            expect(new Set(pattern.colorIndexes).size).toBe(maxColors);
        }
    });

    it('should never let a stitch cross the circle, whatever the resolution', async () => {
        const image = await createImage(100, 100, () => RED);

        for (let resolution = 0; resolution <= 100; resolution += 1) {
            const { columns: size, palette, stitchCodes } = create(image, resolution, 'circle');

            // Find the corner of a stitch that is the farthest from the center.
            let farthestCorner = 0;
            for (let index = 0; index < size ** 2; index += 1) {
                if (stitchCodes[index] !== EMPTY_CELL) {
                    const x = Math.abs((index % size) + 0.5 - size / 2) + 0.5;
                    const y = Math.abs(Math.floor(index / size) + 0.5 - size / 2) + 0.5;
                    farthestCorner = Math.max(farthestCorner, Math.hypot(x, y));
                }
            }

            expect(farthestCorner).toBeLessThanOrEqual(size / 2);
            expect(palette).toHaveLength(1);
        }
    });
});

describe('getDefaultResolution', () => {
    it('should keep small images as they are and reduce large ones', async () => {
        expect(getDefaultResolution(await createImage(32, 32, () => RED))).toBe(100);
        expect(getDefaultResolution(await createImage(400, 100, () => RED))).toBe(30);
    });
});
