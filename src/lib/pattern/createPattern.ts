import { err, ok, Result } from 'neverthrow';
import { createStitchLayers } from './createStitchLayers';
import { detectPartialStitches } from './detectPartialStitches';
import type { PartialStitch, Pattern, PatternShape } from './pattern';
import { reduceColors } from './reduceColors';

/** Longest side, in stitches, of the pattern shown right after an import. */
const DEFAULT_STITCHES = 120;

/** Size, in stitches, of the smallest circle that contains a whole stitch. */
const MIN_CIRCLE_SIZE = 3;

/** Opacity from which a pixel becomes a stitch, from 0 to 255. */
const MIN_ALPHA = 128;

/** Largest number of pixels of the image, on each side of a cell, used to choose its stitch. */
const MAX_DETAIL = 8;

/** Reason why a pattern cannot be created: the browser does not have enough memory for its size. */
export type PatternError = 'outOfMemory';

/**
 * Part of an image, in pixels.
 * @property height The height of the area.
 * @property width The width of the area.
 * @property x The position of the left side of the area.
 * @property y The position of the top side of the area.
 */
type ImageArea = {
    height: number;
    width: number;
    x: number;
    y: number;
};

/**
 * Gives the resolution to use for a newly imported image, so that its stitches are large enough to be seen.
 * @param image The imported image.
 * @returns The resolution, from 1 to 100.
 */
export function getDefaultResolution(image: ImageBitmap): number {
    const longestSide = Math.max(image.width, image.height);
    const resolution = Math.round((DEFAULT_STITCHES / longestSide) * 100);
    return Math.min(100, Math.max(1, resolution));
}

/**
 * Gives the part of an image that is used for a pattern.
 * @param image The image to convert.
 * @param shape The shape of the pattern.
 * @returns The largest square at the center of the image for a circle, or the whole image otherwise.
 */
function getSourceArea(image: ImageBitmap, shape: PatternShape): ImageArea {
    if (shape !== 'circle') {
        return { height: image.height, width: image.width, x: 0, y: 0 };
    }

    const side = Math.min(image.width, image.height);
    return {
        height: side,
        width: side,
        x: Math.floor((image.width - side) / 2),
        y: Math.floor((image.height - side) / 2),
    };
}

/**
 * Gives the smallest number of stitches allowed on each side of a pattern.
 * @param shape The shape of the pattern.
 * @returns The number of stitches.
 */
function getMinSize(shape: PatternShape): number {
    if (shape === 'circle') {
        return MIN_CIRCLE_SIZE;
    }
    return 1;
}

/**
 * Draws a part of an image on a new canvas, with one pixel per stitch.
 * @param image The image to draw.
 * @param area The part of the image to draw.
 * @param columns The width of the canvas.
 * @param rows The height of the canvas.
 * @returns The context of the canvas, or an error if the canvas is too large.
 */
function resizeImage(
    image: ImageBitmap,
    area: ImageArea,
    columns: number,
    rows: number,
): Result<OffscreenCanvasRenderingContext2D, PatternError> {
    const context = new OffscreenCanvas(columns, rows).getContext('2d', { willReadFrequently: true });
    if (!context) {
        return err('outOfMemory');
    }

    // At 100%, pixels are copied as they are. Below, each stitch blends the pixels it replaces.
    context.imageSmoothingEnabled = columns !== area.width || rows !== area.height;
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, columns, rows);

    return ok(context);
}

/**
 * Reads all the pixels of a canvas.
 * @param context The context of the canvas.
 * @returns The pixels, or an error if there are too many of them.
 */
function readPixels(context: OffscreenCanvasRenderingContext2D): Result<ImageData, PatternError> {
    const { height, width } = context.canvas;
    return Result.fromThrowable(
        () => context.getImageData(0, 0, width, height),
        (): PatternError => 'outOfMemory',
    )();
}

/**
 * Finds the cells of a pattern that are not made with a cross.
 * @param image The image to convert.
 * @param area The part of the image to convert.
 * @param pixels The colors of the pattern, with one pixel per cell. They are adjusted to the chosen stitches.
 * @returns The stitch of each of these cells, by position of the cell, or an error if the image is too large.
 */
function findPartialStitches(
    image: ImageBitmap,
    area: ImageArea,
    pixels: ImageData,
): Result<Map<number, PartialStitch>, PatternError> {
    const { height: rows, width: columns } = pixels;
    const detail = Math.min(MAX_DETAIL, Math.floor(area.width / columns), Math.floor(area.height / rows));

    // Near 100%, a cell is a single pixel of the image: it has no shape, so it is always a cross.
    if (detail < 2) {
        return ok(new Map());
    }

    return resizeImage(image, area, columns * detail, rows * detail)
        .andThen(readPixels)
        .map(detailedImage => detectPartialStitches(detailedImage, detail, pixels));
}

/**
 * Checks if a whole stitch, including its corners, is inside of the circle that fits in the pattern.
 * @param column The column of the stitch.
 * @param row The row of the stitch.
 * @param size The number of stitches on each side of the pattern.
 * @returns True if no part of the stitch is outside of the circle.
 */
function isInsideCircle(column: number, row: number, size: number): boolean {
    const radius = size / 2;

    // Distance between the center of the circle and the farthest corner of the stitch.
    const farthestX = Math.abs(column + 0.5 - radius) + 0.5;
    const farthestY = Math.abs(row + 0.5 - radius) + 0.5;

    return farthestX ** 2 + farthestY ** 2 <= radius ** 2;
}

/**
 * Makes each pixel either opaque or transparent, since a stitch is either there or not.
 * @details Pixels that are mostly transparent, or that do not fit in the shape, become transparent.
 * @param pixels The pixels of the pattern, which are modified.
 * @param shape The shape of the pattern.
 */
function removeHiddenStitches({ data, height, width }: ImageData, shape: PatternShape): void {
    for (let row = 0; row < height; row += 1) {
        for (let column = 0; column < width; column += 1) {
            const alphaIndex = (row * width + column) * 4 + 3;
            const isVisible = (data[alphaIndex] ?? 0) >= MIN_ALPHA;
            const isInsideShape = shape !== 'circle' || isInsideCircle(column, row, width);

            if (isVisible && isInsideShape) {
                data[alphaIndex] = 255;
            } else {
                data[alphaIndex] = 0;
            }
        }
    }
}

/**
 * Converts an image to a cross stitch pattern.
 * @param image The image to convert.
 * @param resolution The percentage of the pixels to keep on each side: at 100, each pixel of the image is a stitch.
 * @param shape The shape of the pattern. A circle keeps the largest disc at the center of the image.
 * @param maxColors The maximum number of colors of the pattern.
 * @returns The pattern, or an error if it is too large.
 */
export function createPattern(
    image: ImageBitmap,
    resolution: number,
    shape: PatternShape,
    maxColors: number,
): Result<Pattern, PatternError> {
    // Compute the size of the pattern.
    const area = getSourceArea(image, shape);
    const minSize = getMinSize(shape);
    const columns = Math.max(minSize, Math.round((area.width * resolution) / 100));
    const rows = Math.max(minSize, Math.round((area.height * resolution) / 100));

    return resizeImage(image, area, columns, rows).andThen(context =>
        readPixels(context).andThen(pixels =>
            findPartialStitches(image, area, pixels).map(partialStitches => {
                // Finish the colors, then write them back on the canvas.
                removeHiddenStitches(pixels, shape);
                const colors = reduceColors(pixels.data, maxColors);
                context.putImageData(pixels, 0, 0);

                const { canvas } = context;
                const layers = createStitchLayers(canvas, pixels, partialStitches);
                return { canvas, colors, columns, layers, rows, shape };
            }),
        ),
    );
}
