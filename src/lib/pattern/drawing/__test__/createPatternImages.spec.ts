import { describe, expect, it } from 'vitest';
import { createPatternImages } from '../createPatternImages';
import { EMPTY_CELL, getStitchCode, type Pattern } from '../../pattern';

const CLEAR = [0, 0, 0, 0];
const RED = [255, 0, 0, 255];
const BLUE = [16, 32, 255, 255];

/**
 * Creates a pattern with a single row, whose colors are red then blue.
 * @param colorIndexes The position in the palette of the color of each cell.
 * @param stitchCodes The code of the stitch of each cell.
 * @returns The pattern.
 */
function createRow(colorIndexes: number[], stitchCodes: number[]): Pattern {
    return {
        colorIndexes: Uint16Array.from(colorIndexes),
        columns: colorIndexes.length,
        palette: [
            { count: 1, hex: '#FF0000' },
            { count: 1, hex: '#1020FF' },
        ],
        rows: 1,
        shape: 'square',
        stitchCodes: Uint8Array.from(stitchCodes),
    };
}

/**
 * Reads the pixels of a canvas.
 * @param canvas The canvas to read.
 * @returns The RGBA values of the pixels.
 */
function readPixels(canvas: OffscreenCanvas): number[] {
    const pixels = canvas.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height);
    return Array.from(pixels?.data ?? []);
}

describe('createPatternImages', () => {
    it('should separate the cells by stitch', () => {
        const stitchCodes = [getStitchCode('top'), EMPTY_CELL, getStitchCode('cross')];
        const { canvas, layers } = createPatternImages(createRow([0, 0, 1], stitchCodes));

        expect(readPixels(canvas)).toEqual([...RED, ...CLEAR, ...BLUE]);
        expect(layers.map(layer => ({ pixels: readPixels(layer.canvas), stitch: layer.stitch }))).toEqual([
            { pixels: [...CLEAR, ...CLEAR, ...BLUE], stitch: 'cross' },
            { pixels: [...RED, ...CLEAR, ...CLEAR], stitch: 'top' },
        ]);
    });

    it('should use the same image when there is a single type of stitch', () => {
        const { canvas, layers } = createPatternImages(createRow([0, 1], [getStitchCode('cross'), EMPTY_CELL]));

        expect(layers).toHaveLength(1);
        expect(layers[0]?.canvas).toBe(canvas);
        expect(readPixels(canvas)).toEqual([...RED, ...CLEAR]);
    });
});
