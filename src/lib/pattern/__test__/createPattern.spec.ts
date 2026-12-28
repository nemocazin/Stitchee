import { describe, expect, it } from 'vitest';
import { createPattern, getDefaultResolution } from '../createPattern';
import type { Pattern, PatternShape } from '../pattern';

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
 * Reads the pixels of a canvas.
 * @param canvas The canvas to read.
 * @returns The RGBA values of the pixels.
 */
function readPixels(canvas: OffscreenCanvas): Uint8ClampedArray<ArrayBuffer> {
    const pixels = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height);
    return pixels?.data ?? new Uint8ClampedArray();
}

describe('createPattern', () => {
    it('should keep every pixel at 100%', async () => {
        const getPixel = (x: number, y: number) => [RED, BLUE, GREEN][(x * y) % 3] ?? CLEAR;
        const image = await createImage(12, 8, getPixel);
        const pattern = create(image, 100, 'square');

        expect(pattern).toMatchObject({ columns: 12, rows: 8 });
        const expected = Array.from({ length: 96 }, (_, index) => getPixel(index % 12, Math.floor(index / 12))).flat();
        expect(Array.from(readPixels(pattern.canvas))).toEqual(expected);
    });

    it('should reduce both sides below 100%', async () => {
        const image = await createImage(200, 100, () => RED);

        expect(create(image, 25, 'square')).toMatchObject({
            columns: 50,
            rows: 25,
            colors: [{ count: 1250, hex: '#FF0000' }],
        });
        expect(create(image, 0, 'square')).toMatchObject({ columns: 1, rows: 1 });
    });

    it('should blend the pixels that a stitch replaces', async () => {
        // A checkerboard of black and white pixels must become gray.
        const image = await createImage(800, 800, (x, y) => [BLACK, WHITE][(x + y) % 2] ?? CLEAR);
        const pattern = create(image, 5, 'square');

        const reds = Array.from(readPixels(pattern.canvas)).filter((_, index) => index % 4 === 0);
        expect(Math.min(...reds)).toBeGreaterThan(110);
        expect(Math.max(...reds)).toBeLessThan(145);
    });

    it('should sort the colors and ignore transparent pixels', async () => {
        const image = await createRow([CLEAR, 1], [BLUE, 1], [RED, 2]);

        expect(create(image, 100, 'square')).toMatchObject({
            colors: [
                { count: 2, hex: '#FF0000' },
                { count: 1, hex: '#0000FF' },
            ],
        });
        // The counts must not leak from one pattern to the next.
        expect(create(image, 100, 'square').colors[0]?.count).toBe(2);
    });

    it('should separate the stitches by type', async () => {
        // A triangle in a single cell, next to a full cell.
        const image = await createImage(16, 8, (x, y) => {
            if (x >= 8 || x <= y) {
                return RED;
            }
            return CLEAR;
        });
        const { layers } = createPattern(image, 12.5, 'square', 60)._unsafeUnwrap();

        const visibleCells = layers.map(({ canvas, stitch }) => {
            const alphas = Array.from(readPixels(canvas)).filter((_, index) => index % 4 === 3);
            return { alphas, stitch };
        });
        expect(visibleCells).toEqual([
            { alphas: [0, 255], stitch: 'cross' },
            { alphas: [255, 0], stitch: 'diagonalDown' },
        ]);
    });

    it('should merge the shades that look alike into the most used one', async () => {
        const image = await createRow([RED, 5], [ALMOST_RED, 3], [BLUE, 2]);
        const pattern = create(image, 100, 'square');

        expect(pattern.colors).toEqual([
            { count: 8, hex: '#FF0000' },
            { count: 2, hex: '#0000FF' },
        ]);
        expect(Array.from(readPixels(pattern.canvas)).slice(5 * 4, 6 * 4)).toEqual(RED);
    });

    it('should keep the center disc of the image for a circle', async () => {
        const image = await createImage(30, 10, x => [BLUE, RED, BLUE][Math.floor(x / 10)] ?? CLEAR);
        const pattern = create(image, 100, 'circle');

        expect(pattern).toMatchObject({ columns: 10, rows: 10 });
        expect(pattern.colors).toEqual([{ count: 60, hex: '#FF0000' }]);
    });

    it('should merge the closest colors first when there are too many', async () => {
        // Orange is closer to red than blue is, and blue must stay even though it is the least used color.
        const image = await createRow([RED, 5], [ORANGE, 4], [BLUE, 1]);

        expect(create(image, 100, 'square', 3).colors).toHaveLength(3);
        expect(create(image, 100, 'square', 2).colors).toEqual([
            { count: 9, hex: '#FF0000' },
            { count: 1, hex: '#0000FF' },
        ]);
    });

    it('should never have more colors than the maximum', async () => {
        const image = await createImage(64, 64, (x, y) => [x * 4, y * 4, (x * y) % 256, 255]);

        for (const maxColors of [2, 10, 40]) {
            const { canvas, colors } = create(image, 100, 'square', maxColors);
            expect(colors).toHaveLength(maxColors);
            expect(colors.reduce((total, { count }) => total + count, 0)).toBe(64 * 64);
            const drawn = new Set(new Uint32Array(readPixels(canvas).buffer));
            expect(drawn.size).toBe(maxColors);
        }
    });

    it('should never let a stitch cross the circle, whatever the resolution', async () => {
        const image = await createImage(100, 100, () => RED);

        for (let resolution = 0; resolution <= 100; resolution += 1) {
            const { canvas, colors, columns: size } = create(image, resolution, 'circle');
            const data = readPixels(canvas);

            // Find the corner of a stitch that is the farthest from the center.
            let farthestCorner = 0;
            for (let index = 0; index < size ** 2; index += 1) {
                if (data[index * 4 + 3] !== 0) {
                    const x = Math.abs((index % size) + 0.5 - size / 2) + 0.5;
                    const y = Math.abs(Math.floor(index / size) + 0.5 - size / 2) + 0.5;
                    farthestCorner = Math.max(farthestCorner, Math.hypot(x, y));
                }
            }

            expect(farthestCorner).toBeLessThanOrEqual(size / 2);
            expect(colors).toHaveLength(1);
        }
    });
});

describe('getDefaultResolution', () => {
    it('should keep small images as they are and reduce large ones', async () => {
        expect(getDefaultResolution(await createImage(32, 32, () => RED))).toBe(100);
        expect(getDefaultResolution(await createImage(400, 100, () => RED))).toBe(30);
    });
});
