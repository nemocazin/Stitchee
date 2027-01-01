import { err, ok, Result } from 'neverthrow';
import { STITCHES, type Pattern, type PatternColor, type PatternShape } from '$lib/pattern/pattern';
import type { ProjectSnapshot } from '$lib/project/patternProject.svelte';
import type { RecoloringState } from '$lib/project/recoloring';

/** Identifies the files of the app. */
export const FILE_FORMAT = 'stitchee';

/** Version of the content of the files. It must increase when older versions of the app cannot read them anymore. */
export const FILE_VERSION = 1;

/** Largest number of cells on each side of a pattern. An image cannot be larger either. */
const MAX_SIDE = 16_384;

/** Reason why the content of a file is not a project that can be opened. */
export type DecodingError = 'damaged' | 'tooRecent';

/**
 * The beginning of a file. It describes everything but the cells and the image, which come after it.
 * @property format Always `FILE_FORMAT`.
 * @property hasCellEdits True if the content of some cells has been changed by hand.
 * @property imageType The MIME type of the image, or undefined if there is none.
 * @property pattern The pattern, without its cells.
 * @property recoloring The colors of the image that the user has replaced.
 * @property settings The settings of the pattern, without the image.
 * @property version The version of the content of the file.
 */
export type ProjectHeader = {
    format: string;
    hasCellEdits: boolean;
    imageType: string | undefined;
    pattern: Omit<Pattern, 'colorIndexes' | 'stitchCodes'>;
    recoloring: RecoloringState;
    settings: Omit<ProjectSnapshot['settings'], 'imageFile'>;
    version: number;
};

/**
 * Checks if a value is an object, whose properties are still unknown.
 * @param value The value to check.
 * @returns True for an object.
 */
function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

/**
 * Checks if a value is a whole number between two limits.
 * @param value The value to check.
 * @param min The smallest number.
 * @param max The largest number.
 * @returns True if the number is in the limits.
 */
function isInteger(value: unknown, min: number, max: number): value is number {
    return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

/**
 * Checks if a value is a color.
 * @param value The value to check.
 * @returns True for a color written as #RRGGBB.
 */
function isHex(value: unknown): value is string {
    return typeof value === 'string' && /^#[\dA-F]{6}$/i.test(value);
}

/**
 * Checks if a value is a list of colors.
 * @param value The value to check.
 * @returns True if there are only colors.
 */
function isHexList(value: unknown): value is string[] {
    return Array.isArray(value) && value.every(isHex);
}

/**
 * Checks if a value is the shape of a pattern.
 * @param value The value to check.
 * @returns True for a shape.
 */
function isShape(value: unknown): value is PatternShape {
    return value === 'circle' || value === 'square';
}

/**
 * Checks if a value is a color of a palette.
 * @param value The value to check.
 * @returns True for a color with its number of stitches.
 */
function isPatternColor(value: unknown): value is PatternColor {
    return isObject(value) && isHex(value['hex']) && isInteger(value['count'], 0, MAX_SIDE ** 2);
}

/**
 * Checks if a value is a pattern without its cells.
 * @param value The value to check.
 * @returns True for a pattern that can be displayed.
 */
function isPattern(value: unknown): value is ProjectHeader['pattern'] {
    if (!isObject(value)) {
        return false;
    }
    const { columns, palette, rows, shape } = value;
    return (
        isInteger(columns, 1, MAX_SIDE) &&
        isInteger(rows, 1, MAX_SIDE) &&
        isShape(shape) &&
        (shape !== 'circle' || columns === rows) &&
        Array.isArray(palette) &&
        palette.every(isPatternColor)
    );
}

/**
 * Checks if a value contains the replaced colors of an image.
 * @param value The value to check.
 * @returns True if all the colors are valid.
 */
function isRecoloring(value: unknown): value is RecoloringState {
    if (!isObject(value)) {
        return false;
    }
    const { initialColors, newColors, originalColors } = value;
    return (
        isHexList(initialColors) &&
        isHexList(originalColors) &&
        Array.isArray(newColors) &&
        newColors.every(colors => isHexList(colors) && colors.length === 2)
    );
}

/**
 * Checks if a value contains the settings of a pattern.
 * @param value The value to check.
 * @returns True if all the settings can be used.
 */
function isSettings(value: unknown): value is ProjectHeader['settings'] {
    if (!isObject(value)) {
        return false;
    }
    const { blankColumns, blankRows, fileName, maxColors, resolution, shape } = value;
    return (
        isInteger(blankColumns, 1, MAX_SIDE) &&
        isInteger(blankRows, 1, MAX_SIDE) &&
        (fileName === undefined || typeof fileName === 'string') &&
        isInteger(maxColors, 1, MAX_SIDE) &&
        typeof resolution === 'number' &&
        resolution > 0 &&
        resolution <= 100 &&
        isShape(shape)
    );
}

/**
 * Checks if an object is the whole beginning of a file.
 * @param value The object to check.
 * @returns True if nothing is missing.
 */
function isHeader(value: Record<string, unknown>): value is ProjectHeader & Record<string, unknown> {
    const { hasCellEdits, imageType, pattern, recoloring, settings } = value;
    return (
        typeof hasCellEdits === 'boolean' &&
        (imageType === undefined || typeof imageType === 'string') &&
        isPattern(pattern) &&
        isRecoloring(recoloring) &&
        isSettings(settings)
    );
}

/**
 * Reads the beginning of a file.
 * @param text The beginning of the file, as JSON.
 * @returns The header, or an error if it cannot be used.
 */
export function parseHeader(text: string): Result<ProjectHeader, DecodingError> {
    const parseJson = Result.fromThrowable(
        (json: string): unknown => JSON.parse(json),
        (): DecodingError => 'damaged',
    );

    return parseJson(text).andThen(header => {
        if (!isObject(header) || header['format'] !== FILE_FORMAT || !isInteger(header['version'], 1, Infinity)) {
            return err<ProjectHeader, DecodingError>('damaged');
        }
        // The rest of a newer file can be different, so it is not checked.
        if (header['version'] > FILE_VERSION) {
            return err<ProjectHeader, DecodingError>('tooRecent');
        }
        if (!isHeader(header)) {
            return err<ProjectHeader, DecodingError>('damaged');
        }
        return ok<ProjectHeader, DecodingError>(header);
    });
}

/**
 * Checks if the cells of a pattern only use existing stitches and colors.
 * @param pattern The pattern to check.
 * @returns True if it can be displayed.
 */
export function hasValidCells({ colorIndexes, palette, stitchCodes }: Pattern): boolean {
    return stitchCodes.every(
        (code, cell) => code === 0 || (code <= STITCHES.length && (colorIndexes[cell] ?? 0) < palette.length),
    );
}
