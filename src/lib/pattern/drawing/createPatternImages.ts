import { parseHex } from '$lib/color/color';
import { EMPTY_CELL, getStitchCode, STITCHES, type Pattern, type Stitch } from '../pattern';

/**
 * The cells of a pattern that are made with the same stitch.
 * @property canvas The colors of the cells, with one pixel per cell. The other cells are transparent.
 * @property stitch The stitch of the cells.
 */
export type StitchLayer = {
    canvas: OffscreenCanvas;
    stitch: Stitch;
};

/**
 * The images used to draw a pattern quickly, whatever its size.
 * @property canvas The colors of all the cells, with one pixel per cell. Empty cells are transparent.
 * @property layers The same cells, separated by stitch so that all the cells of a layer can be drawn at once.
 */
export type PatternImages = {
    canvas: OffscreenCanvas;
    layers: StitchLayer[];
};

/**
 * Converts a color to the value of an opaque pixel.
 * @details The bytes of a pixel are in the order red, green, blue, alpha, and the processor reads the last one first.
 * @param hex The color, as #RRGGBB.
 * @returns The four values of the pixel, as a single number.
 */
function toPixel(hex: string): number {
    const rgb = parseHex(hex) ?? 0;
    const red = rgb >> 16;
    const green = (rgb >> 8) & 0xff;
    const blue = rgb & 0xff;

    // The last operator makes the number positive.
    return ((0xff << 24) | (blue << 16) | (green << 8) | red) >>> 0;
}

/**
 * Draws the cells of a pattern on a new canvas, with one pixel per cell.
 * @param pattern The pattern to draw.
 * @param isDrawn Tells if a cell is drawn, from the code of its stitch.
 * @returns The canvas.
 */
function drawCells(pattern: Pattern, isDrawn: (stitchCode: number) => boolean): OffscreenCanvas {
    const { colorIndexes, columns, palette, rows, stitchCodes } = pattern;
    const palettePixels = Uint32Array.from(palette, ({ hex }) => toPixel(hex));

    // Write each pixel at once instead of its four values, because it is faster.
    const image = new ImageData(columns, rows);
    const pixels = new Uint32Array(image.data.buffer);
    for (let cell = 0; cell < pixels.length; cell += 1) {
        if (isDrawn(stitchCodes[cell] ?? EMPTY_CELL)) {
            pixels[cell] = palettePixels[colorIndexes[cell] ?? 0] ?? 0;
        }
    }

    const canvas = new OffscreenCanvas(columns, rows);
    canvas.getContext('2d')?.putImageData(image, 0, 0);
    return canvas;
}

/**
 * Creates the images used to draw a pattern.
 * @param pattern The pattern to draw.
 * @returns The images. There is one layer for each stitch used by the pattern.
 */
export function createPatternImages(pattern: Pattern): PatternImages {
    const canvas = drawCells(pattern, stitchCode => stitchCode !== EMPTY_CELL);
    const usedStitches = STITCHES.filter(stitch => pattern.stitchCodes.includes(getStitchCode(stitch)));

    // With a single type of stitch, the layer is the whole pattern.
    const [firstStitch] = usedStitches;
    if (firstStitch && usedStitches.length === 1) {
        return { canvas, layers: [{ canvas, stitch: firstStitch }] };
    }

    const layers = usedStitches.map(stitch => {
        const layerCode = getStitchCode(stitch);
        return { canvas: drawCells(pattern, stitchCode => stitchCode === layerCode), stitch };
    });
    return { canvas, layers };
}
