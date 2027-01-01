import { err, ok, Result } from 'neverthrow';
import { detectStitches, type DetectedStitch } from './detectStitches';
import { EMPTY_CELL, getStitchCode, isInsideShape, type Pattern, type PatternShape } from '../pattern';
import { getImagePatternSize, getSourceArea, type ImageArea } from './patternSize';
import { VALUES_PER_PIXEL } from './pixels';
import { reduceColors } from './reduceColors';
import { log } from '$lib/shared/log';

/** Opacity from which a pixel becomes a stitch, from 0 to 255. */
const MIN_ALPHA = 128;

/** Largest number of pixels of the image, on each side of a cell, used to choose its stitch. */
const MAX_DETAIL = 8;

/** Reason why a pattern cannot be created: the browser does not have enough memory for its size. */
export type PatternError = 'outOfMemory';

/**
 * Resizes a part of an image.
 * @param image The image to resize.
 * @param area The part of the image to resize.
 * @param width The new width.
 * @param height The new height.
 * @returns The pixels of the resized image, or an error if there are too many of them.
 */
function resizeImage(
    image: ImageBitmap,
    area: ImageArea,
    width: number,
    height: number,
): Result<ImageData, PatternError> {
    const context = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
    if (!context) {
        log.error(`There is no canvas of ${width} × ${height}.`);
        return err('outOfMemory');
    }

    // At their original size, pixels are copied as they are. Otherwise, each new pixel blends the ones it replaces.
    context.imageSmoothingEnabled = width !== area.width || height !== area.height;
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, width, height);

    return Result.fromThrowable(
        () => context.getImageData(0, 0, width, height),
        (error): PatternError => {
            log.error(`The pixels of a canvas of ${width} × ${height} cannot be read.`, error);
            return 'outOfMemory';
        },
    )();
}

/**
 * Chooses the stitches of a pattern from the shapes of the image.
 * @param image The image to convert.
 * @param area The part of the image to convert.
 * @param columns The number of cells in a row.
 * @param rows The number of cells in a column.
 * @returns The stitch of each cell that contains a clear shape, by position, or an error if the image is too large.
 */
function findStitches(
    image: ImageBitmap,
    area: ImageArea,
    columns: number,
    rows: number,
): Result<Map<number, DetectedStitch>, PatternError> {
    const detail = Math.min(MAX_DETAIL, Math.floor(area.width / columns), Math.floor(area.height / rows));

    // Near 100%, a cell is a single pixel of the image, so it has no shape.
    if (detail < 2) {
        return ok(new Map());
    }

    return resizeImage(image, area, columns * detail, rows * detail).map(detailedImage =>
        detectStitches(detailedImage, detail),
    );
}

/**
 * Gives the color of the shapes to the cells that contain them.
 * @param pixels The colors of the pattern, with one pixel per cell, which are modified.
 * @param detectedStitches The stitches chosen from the shapes, by position of the cell.
 */
function applyShapeColors({ data }: ImageData, detectedStitches: Map<number, DetectedStitch>): void {
    for (const [cell, { color, stitch }] of detectedStitches) {
        const index = cell * VALUES_PER_PIXEL;
        data.set(color, index);

        // Without a stitch, the cell keeps its opacity: it stays empty if the image is transparent.
        if (stitch) {
            data[index + 3] = 255;
        }
    }
}

/**
 * Lists the stitches of a pattern.
 * @param pixels The colors of the pattern, with one pixel per cell. Transparent pixels are empty cells.
 * @param detectedStitches The stitches chosen from the shapes, by position of the cell. Other cells are crosses.
 * @returns The code of the stitch of each cell.
 */
function createStitchCodes({ data }: ImageData, detectedStitches: Map<number, DetectedStitch>): Uint8Array {
    const stitchCodes = new Uint8Array(data.length / VALUES_PER_PIXEL).fill(getStitchCode('cross'));
    for (const [cell, { stitch }] of detectedStitches) {
        if (stitch) {
            stitchCodes[cell] = getStitchCode(stitch);
        }
    }

    for (let cell = 0; cell < stitchCodes.length; cell += 1) {
        if (data[cell * VALUES_PER_PIXEL + 3] === 0) {
            stitchCodes[cell] = EMPTY_CELL;
        }
    }
    return stitchCodes;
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
            const alphaIndex = (row * width + column) * VALUES_PER_PIXEL + 3;
            const isVisible = (data[alphaIndex] ?? 0) >= MIN_ALPHA;
            const isInside = isInsideShape(shape, column, row, width);

            if (isVisible && isInside) {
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
    const { columns, rows } = getImagePatternSize(image, resolution, shape);

    return resizeImage(image, area, columns, rows).andThen(pixels =>
        findStitches(image, area, columns, rows).map(detectedStitches => {
            applyShapeColors(pixels, detectedStitches);
            removeHiddenStitches(pixels, shape);

            const { colorIndexes, palette } = reduceColors(pixels.data, maxColors);
            const stitchCodes = createStitchCodes(pixels, detectedStitches);
            return { colorIndexes, columns, palette, rows, shape, stitchCodes };
        }),
    );
}
