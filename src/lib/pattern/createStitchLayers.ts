import type { PartialStitch, StitchLayer } from './pattern';

/** Number of values of a pixel in an image: red, green, blue and alpha. */
const VALUES_PER_PIXEL = 4;

/**
 * Draws pixels on a new canvas.
 * @param pixels The pixels to draw.
 * @returns The canvas.
 */
function createCanvas(pixels: ImageData): OffscreenCanvas {
    const canvas = new OffscreenCanvas(pixels.width, pixels.height);
    canvas.getContext('2d')?.putImageData(pixels, 0, 0);
    return canvas;
}

/**
 * Separates the cells of a pattern by stitch, so that all the cells of a layer can be drawn at once.
 * @param canvas The canvas of the whole pattern.
 * @param pixels The pixels of this canvas.
 * @param partialStitches The stitch of each cell that is not a cross, by position of the cell.
 * @returns One layer for the crosses, and one for each other stitch used by the pattern.
 */
export function createStitchLayers(
    canvas: OffscreenCanvas,
    pixels: ImageData,
    partialStitches: Map<number, PartialStitch>,
): StitchLayer[] {
    // Without partial stitches, the crosses are the whole pattern.
    if (partialStitches.size === 0) {
        return [{ canvas, stitch: 'cross' }];
    }

    // Move each partial stitch from the crosses to its own layer.
    const { height, width } = pixels;
    const crossPixels = new ImageData(new Uint8ClampedArray(pixels.data), width, height);
    const partialPixels = new Map<PartialStitch, ImageData>();
    for (const [cellIndex, stitch] of partialStitches) {
        const layerPixels = partialPixels.get(stitch) ?? new ImageData(width, height);
        partialPixels.set(stitch, layerPixels);

        const start = cellIndex * VALUES_PER_PIXEL;
        const end = start + VALUES_PER_PIXEL;
        layerPixels.data.set(pixels.data.subarray(start, end), start);
        crossPixels.data.fill(0, start, end);
    }

    const partialLayers = Array.from(partialPixels, ([stitch, layerPixels]) => ({
        canvas: createCanvas(layerPixels),
        stitch,
    }));
    return [{ canvas: createCanvas(crossPixels), stitch: 'cross' }, ...partialLayers];
}
