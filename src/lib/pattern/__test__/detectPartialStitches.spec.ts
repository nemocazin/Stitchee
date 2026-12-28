import { describe, expect, it } from 'vitest';
import { detectPartialStitches } from '../detectPartialStitches';
import type { Stitch } from '../pattern';

/** Number of pixels on each side of the tested cells. */
const DETAIL = 8;

/**
 * Finds the stitch of a cell in which a red shape is drawn.
 * @param isCovered Tells if a pixel is part of the shape, from its position.
 * @param background The value of every channel of the other pixels: 0 for transparent, or 255 for white.
 * @returns The stitch, and the color of the cell. The color is green if the cell keeps its original color.
 */
function detect(isCovered: (x: number, y: number) => boolean, background = 0): { color: number[]; stitch: Stitch } {
    const image = new ImageData(DETAIL, DETAIL);
    image.data.fill(background);
    for (let index = 0; index < DETAIL ** 2; index += 1) {
        if (isCovered(index % DETAIL, Math.floor(index / DETAIL))) {
            image.data.set([255, 0, 0, 255], index * 4);
        }
    }

    const pixels = new ImageData(new Uint8ClampedArray([0, 255, 0, 255]), 1, 1);
    const partialStitches = detectPartialStitches(image, DETAIL, pixels);
    return { color: Array.from(pixels.data), stitch: partialStitches.get(0) ?? 'cross' };
}

describe('detectPartialStitches', () => {
    it.each([
        ['cross', 'a half', (x: number) => x < 4],
        ['cross', 'a large part', (x: number, y: number) => x > 0 && y > 0],
        ['diagonalDown', 'a triangle', (x: number, y: number) => x <= y],
        ['diagonalDown', 'a line', (x: number, y: number) => x === y],
        ['diagonalDown', 'a shifted line', (x: number, y: number) => x === y + 2],
        ['diagonalUp', 'a triangle', (x: number, y: number) => x + y <= 7],
        ['diagonalUp', 'a thick line', (x: number, y: number) => Math.abs(x + y - 7) <= 1],
        ['left', 'a line', (x: number) => x < 2],
        ['right', 'a line', (x: number) => x === 7],
        ['right', 'a line that is not on the edge', (x: number) => x === 5],
        ['top', 'a line', (_x: number, y: number) => y === 0],
        ['bottom', 'a line', (_x: number, y: number) => y > 5],
        ['topLeft', 'a corner', (x: number, y: number) => x < 2 || y < 2],
        ['bottomRight', 'a corner', (x: number, y: number) => x === 7 || y === 7],
    ])('should find the stitch "%s" for %s', (stitch, _shape, isCovered) => {
        // White is the color of the fabric, so it is empty just like transparent pixels.
        expect(detect(isCovered, 0)).toEqual({ color: [255, 0, 0, 255], stitch });
        expect(detect(isCovered, 255)).toEqual({ color: [255, 0, 0, 255], stitch });
    });

    it('should ignore the blurry edges of a line', () => {
        const image = new ImageData(DETAIL, DETAIL);
        image.data.fill(255);
        for (let y = 0; y < DETAIL; y += 1) {
            // A red line, with a pale pink pixel on each side.
            image.data.set([255, 200, 200, 255, 255, 0, 0, 255, 255, 0, 0, 255, 255, 200, 200, 255], y * DETAIL * 4);
        }

        const pixels = new ImageData(1, 1);
        expect(detectPartialStitches(image, DETAIL, pixels).get(0)).toBe('left');
        expect(Array.from(pixels.data)).toEqual([255, 0, 0, 255]);
    });

    it('should make a cross and keep the original color when there is no clear shape', () => {
        const expected = { color: [0, 255, 0, 255], stitch: 'cross' };
        expect(detect(() => true)).toEqual(expected);
        expect(detect(() => false)).toEqual(expected);
        expect(detect((x, y) => x % 3 === 0 && y % 3 === 0)).toEqual(expected);
    });

    it('should erase a shape that is too small', () => {
        expect(detect((x, y) => x + y < 2)).toEqual({ color: [255, 255, 255, 255], stitch: 'cross' });
    });
});
