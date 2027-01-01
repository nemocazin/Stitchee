import { clamp } from '$lib/shared/clamp';
import type { Pattern, PatternShape } from '../pattern';

/** Longest side, in stitches, of the pattern shown right after an import. */
const DEFAULT_STITCHES = 120;

/** Size, in stitches, of the smallest circle that contains a whole stitch. */
const MIN_CIRCLE_SIZE = 3;

/** Number of cells of a pattern on each side. */
export type PatternSize = Pick<Pattern, 'columns' | 'rows'>;

/**
 * Part of an image, in pixels.
 * @property height The height of the area.
 * @property width The width of the area.
 * @property x The position of the left side of the area.
 * @property y The position of the top side of the area.
 */
export type ImageArea = {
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
    return clamp(resolution, 1, 100);
}

/**
 * Gives the smallest number of stitches allowed on each side of a pattern.
 * @param shape The shape of the pattern.
 * @returns The number of stitches.
 */
export function getMinSize(shape: PatternShape): number {
    if (shape === 'circle') {
        return MIN_CIRCLE_SIZE;
    }
    return 1;
}

/**
 * Gives the part of an image that is used for a pattern.
 * @param image The image to convert.
 * @param shape The shape of the pattern.
 * @returns The largest square at the center of the image for a circle, or the whole image otherwise.
 */
export function getSourceArea(image: ImageBitmap, shape: PatternShape): ImageArea {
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
 * Computes the size of the pattern created from an image.
 * @param image The image to convert.
 * @param resolution The percentage of the pixels to keep on each side.
 * @param shape The shape of the pattern.
 * @returns The size of the pattern.
 */
export function getImagePatternSize(image: ImageBitmap, resolution: number, shape: PatternShape): PatternSize {
    const { height, width } = getSourceArea(image, shape);
    const minSize = getMinSize(shape);
    return {
        columns: Math.max(minSize, Math.round((width * resolution) / 100)),
        rows: Math.max(minSize, Math.round((height * resolution) / 100)),
    };
}
