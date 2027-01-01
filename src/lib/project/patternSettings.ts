import { getImagePatternSize, getMinSize, getSourceArea, type PatternSize } from '$lib/pattern/creation/patternSize';
import type { PatternShape } from '$lib/pattern/pattern';

/**
 * What a pattern is created from.
 * @property blankColumns The number of columns of a blank pattern. It is not used with an image.
 * @property blankRows The number of rows of a blank pattern. It is not used with an image.
 * @property fileName The name of the file of the image, if any.
 * @property image The image to convert, or undefined to start from a blank pattern.
 * @property imageFile The content of the file of the image, if any. It is saved with the project.
 * @property maxColors The maximum number of colors to keep from the image. It is not used without one.
 * @property resolution The percentage of the pixels of the image to keep on each side. It is not used without one.
 * @property shape The shape of the pattern.
 */
export type PatternSettings = {
    blankColumns: number;
    blankRows: number;
    fileName: string | undefined;
    image: ImageBitmap | undefined;
    imageFile: Blob | undefined;
    maxColors: number;
    resolution: number;
    shape: PatternShape;
};

/** Some settings to change. Another image is not a setting: it starts another project. */
export type SettingsChange = Partial<Omit<PatternSettings, 'fileName' | 'image' | 'imageFile'>>;

/** The settings of a new project. */
export const DEFAULT_SETTINGS: PatternSettings = {
    blankColumns: 50,
    blankRows: 50,
    fileName: undefined,
    image: undefined,
    imageFile: undefined,
    maxColors: 20,
    resolution: 100,
    shape: 'square',
};

/** The settings that change a blank pattern. */
const BLANK_PATTERN_SETTINGS: (keyof SettingsChange)[] = ['blankColumns', 'blankRows', 'shape'];

/** The settings that change a pattern created from an image. */
const IMAGE_PATTERN_SETTINGS: (keyof SettingsChange)[] = ['maxColors', 'resolution', 'shape'];

/** Largest number of stitches on each side of a blank pattern. */
const MAX_BLANK_SIZE = 1000;

/**
 * The limits of the size of a pattern.
 * @property max The largest size. An image cannot have more stitches than pixels.
 * @property min The smallest number of stitches on each side.
 */
export type SizeLimits = {
    max: PatternSize;
    min: number;
};

/**
 * Checks if new settings give a different pattern.
 * @param oldSettings The settings of the current pattern.
 * @param newSettings The settings to compare.
 * @returns False if only settings that are not used by the pattern are different.
 */
export function isPatternChanged(oldSettings: PatternSettings, newSettings: PatternSettings): boolean {
    let usedSettings = BLANK_PATTERN_SETTINGS;
    if (newSettings.image) {
        usedSettings = IMAGE_PATTERN_SETTINGS;
    }
    return usedSettings.some(name => newSettings[name] !== oldSettings[name]);
}

/**
 * Computes the size of the pattern created from some settings.
 * @param settings The settings of the pattern.
 * @returns The size of the pattern. A circle is as wide as it is high.
 */
export function getSettingsSize({ blankColumns, blankRows, image, resolution, shape }: PatternSettings): PatternSize {
    if (image) {
        return getImagePatternSize(image, resolution, shape);
    }
    if (shape === 'circle') {
        const diameter = Math.max(getMinSize(shape), Math.min(blankColumns, blankRows));
        return { columns: diameter, rows: diameter };
    }
    return { columns: blankColumns, rows: blankRows };
}

/**
 * Gives the limits of the size that the user can choose.
 * @param settings The settings of the pattern.
 * @returns The limits.
 */
export function getSizeLimits({ image, shape }: PatternSettings): SizeLimits {
    const min = getMinSize(shape);
    if (!image) {
        return { max: { columns: MAX_BLANK_SIZE, rows: MAX_BLANK_SIZE }, min };
    }
    const { height, width } = getSourceArea(image, shape);
    return { max: { columns: Math.max(min, width), rows: Math.max(min, height) }, min };
}

/**
 * Finds the settings to change to give a number of stitches to one side of the pattern.
 * @details The proportions of an image and of a circle are kept, so their other side changes too.
 * @param settings The current settings.
 * @param side The side to change.
 * @param count The number of stitches, which must be in the limits.
 * @returns The settings to change.
 */
export function resizeSide({ image, shape }: PatternSettings, side: keyof PatternSize, count: number): SettingsChange {
    if (image) {
        const { height, width } = getSourceArea(image, shape);
        const pixels = { columns: width, rows: height };
        return { resolution: Math.min(100, (count / pixels[side]) * 100) };
    }
    if (shape === 'circle') {
        return { blankColumns: count, blankRows: count };
    }
    if (side === 'columns') {
        return { blankColumns: count };
    }
    return { blankRows: count };
}
