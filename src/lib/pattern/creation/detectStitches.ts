import { getCell } from '../cellPosition';
import type { Stitch } from '../pattern';
import { VALUES_PER_PIXEL } from './pixels';
import { createStitchTemplates, type StitchTemplate } from './stitchTemplates';

/** Opacity from which a pixel is part of a shape, from 0 to 255. */
const MIN_ALPHA = 128;

/** Pixels closer to white than this are the same color as the fabric, so they are not part of a shape. */
const MIN_CONTRAST = 15;

/**
 * The edges of a shape are blurry, because they are mixed with the white around it.
 * A pixel is part of the shape from this fraction of its highest contrast.
 */
const SHAPE_CONTRAST_RATIO = 0.5;

/** Only the pixels above this fraction of the highest contrast give the color of the shape. */
const COLOR_CONTRAST_RATIO = 0.8;

/** How much a shape must look like a template, from 0 to 1. Below, the shape is too complex. */
const MIN_SIMILARITY = 0.4;

/** Part of the cell that a shape must cover, from 0 to 1. Below, it only sticks out of the next cell. */
const MIN_COVERAGE = 0.08;

/** Color of the fabric. */
const WHITE: RgbColor = [255, 255, 255];

/** Values of a color, from 0 to 255. */
type RgbColor = [red: number, green: number, blue: number];

/**
 * What to make in a cell that contains a shape.
 * @property color The color of the shape, or white if the shape is erased.
 * @property stitch The stitch that represents the shape, or undefined if the shape is erased because it is too small.
 */
export type DetectedStitch = {
    color: RgbColor;
    stitch: Stitch | undefined;
};

/**
 * The shape found in a cell of the pattern.
 * @property color The color of the shape.
 * @property mask The pixels of the cell covered by the shape, row by row: 1 if the pixel is covered, 0 otherwise.
 * @property size The number of covered pixels.
 */
type CellShape = {
    color: RgbColor;
    mask: Uint8Array;
    size: number;
};

/**
 * Measures how much a pixel stands out from the fabric.
 * @param data The RGBA values of the image.
 * @param index The position of the first value of the pixel.
 * @returns The contrast, from 0 for a white or transparent pixel to 255.
 */
function getContrast(data: Uint8ClampedArray, index: number): number {
    if ((data[index + 3] ?? 0) < MIN_ALPHA) {
        return 0;
    }
    return 255 - Math.min(data[index] ?? 0, data[index + 1] ?? 0, data[index + 2] ?? 0);
}

/**
 * Finds the shape drawn in a cell, which is everything that is neither transparent nor white.
 * @param image The detailed image.
 * @param column The column of the cell.
 * @param row The row of the cell.
 * @param detail The number of pixels on each side of a cell.
 * @returns The shape, or undefined if the cell is completely full or completely empty.
 */
function findShape({ data, width }: ImageData, column: number, row: number, detail: number): CellShape | undefined {
    const pixelCount = detail ** 2;

    /**
     * Finds a pixel of the cell in the image.
     * @param position The position of the pixel in the cell, row by row.
     * @returns The position of its first value in the image.
     */
    function getDataIndex(position: number): number {
        const x = column * detail + (position % detail);
        const y = row * detail + Math.floor(position / detail);
        return (y * width + x) * VALUES_PER_PIXEL;
    }

    // Most cells are either full or empty: there is no shape to search in them.
    let filledCount = 0;
    let maxContrast = 0;
    for (let position = 0; position < pixelCount; position += 1) {
        const contrast = getContrast(data, getDataIndex(position));
        maxContrast = Math.max(maxContrast, contrast);
        if (contrast > MIN_CONTRAST) {
            filledCount += 1;
        }
    }
    if (filledCount === 0 || filledCount === pixelCount) {
        return undefined;
    }

    // Separate the shape from its blurry edges.
    const shape: CellShape = { color: [0, 0, 0], mask: new Uint8Array(pixelCount), size: 0 };
    let colorPixelCount = 0;
    for (let position = 0; position < pixelCount; position += 1) {
        const index = getDataIndex(position);
        const contrast = getContrast(data, index);
        if (contrast >= maxContrast * SHAPE_CONTRAST_RATIO) {
            shape.mask[position] = 1;
            shape.size += 1;
        }
        if (contrast >= maxContrast * COLOR_CONTRAST_RATIO) {
            colorPixelCount += 1;
            shape.color[0] += data[index] ?? 0;
            shape.color[1] += data[index + 1] ?? 0;
            shape.color[2] += data[index + 2] ?? 0;
        }
    }

    // Turn the sums into averages.
    const [red, green, blue] = shape.color;
    shape.color = [red / colorPixelCount, green / colorPixelCount, blue / colorPixelCount];
    return shape;
}

/**
 * Measures how much a shape looks like a template.
 * @param shape The shape found in a cell.
 * @param template The template to compare it to.
 * @returns The part of their total area that they have in common, from 0 to 1.
 */
function getSimilarity(shape: CellShape, template: StitchTemplate): number {
    let commonSize = 0;
    for (const [index, value] of shape.mask.entries()) {
        commonSize += value * (template.mask[index] ?? 0);
    }
    return commonSize / (shape.size + template.size - commonSize);
}

/**
 * Finds the stitch that represents a shape the best.
 * @param shape The shape found in a cell.
 * @param templates The templates of the stitches.
 * @returns The stitch, or undefined if the shape does not look like any of them.
 */
function findStitch(shape: CellShape, templates: StitchTemplate[]): Stitch | undefined {
    let bestStitch: Stitch | undefined;
    let bestSimilarity = 0;
    for (const template of templates) {
        const similarity = getSimilarity(shape, template);
        if (similarity >= MIN_SIMILARITY && similarity > bestSimilarity) {
            bestSimilarity = similarity;
            bestStitch = template.stitch;
        }
    }
    return bestStitch;
}

/**
 * Chooses the stitches of a pattern by looking at the shapes of the original image.
 * @details A shape that fills the cell is a cross, a shape cut at an angle is a diagonal, and a thin shape is an edge.
 * @param image The original image, with several pixels per cell.
 * @param detail The number of pixels of this image on each side of a cell.
 * @returns The stitch of each cell that contains a clear shape, by position of the cell, row by row.
 * Other cells are not listed: they are full, empty, or too complex.
 */
export function detectStitches(image: ImageData, detail: number): Map<number, DetectedStitch> {
    const templates = createStitchTemplates(detail);
    const columns = image.width / detail;
    const rows = image.height / detail;
    const detectedStitches = new Map<number, DetectedStitch>();

    for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
            const shape = findShape(image, column, row, detail);
            if (!shape) {
                continue;
            }

            const cell = getCell({ column, row }, columns);
            if (shape.size < detail ** 2 * MIN_COVERAGE) {
                detectedStitches.set(cell, { color: WHITE, stitch: undefined });
                continue;
            }

            const stitch = findStitch(shape, templates);
            if (stitch) {
                detectedStitches.set(cell, { color: shape.color, stitch });
            }
        }
    }
    return detectedStitches;
}
