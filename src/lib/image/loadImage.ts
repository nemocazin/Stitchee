import { err, errAsync, ok, ResultAsync } from 'neverthrow';
import { formatFileSize, log } from '$lib/shared/log';

/** Extensions of the images that can be imported. */
export const ACCEPTED_EXTENSIONS = ['.png', '.jpg', '.jpeg'];

// Beyond this size, browsers silently draw nothing on a canvas.
const MAX_SIDE = 16_384;
const MAX_PIXELS = 100_000_000;

/** Reason why an image cannot be imported. */
export type ImageError = 'tooLarge' | 'unreadable' | 'unsupported';

/**
 * An image that has been imported.
 * @property bitmap The decoded image.
 * @property file The content of its file. It is kept in memory, since the file can be changed or removed later.
 */
export type LoadedImage = {
    bitmap: ImageBitmap;
    file: Blob;
};

/**
 * Checks if the extension of a file is accepted.
 * @param fileName The name of the file.
 * @returns True if the file has an accepted extension, whatever its case.
 */
function hasAcceptedExtension(fileName: string): boolean {
    const lowerCaseName = fileName.toLowerCase();
    return ACCEPTED_EXTENSIONS.some(extension => lowerCaseName.endsWith(extension));
}

/**
 * Checks if an image is too large to be drawn on a canvas.
 * @param image The image to check.
 * @returns True if the image is too large.
 */
function isTooLarge(image: ImageBitmap): boolean {
    const longestSide = Math.max(image.width, image.height);
    const pixelCount = image.width * image.height;
    return longestSide > MAX_SIDE || pixelCount > MAX_PIXELS;
}

/**
 * Decodes an image.
 * @param file The content of the file of the image.
 * @returns The decoded image, or an error if the file is damaged or is too large.
 */
export function decodeImage(file: Blob): ResultAsync<ImageBitmap, ImageError> {
    const decodedImage = ResultAsync.fromPromise(createImageBitmap(file), (error): ImageError => {
        log.error('The image cannot be decoded.', file.type, formatFileSize(file.size), error);
        return 'unreadable';
    });

    return decodedImage.andThen(image => {
        if (isTooLarge(image)) {
            log.warn(`The image is too large: ${image.width} × ${image.height}.`);
            image.close();
            return err<ImageBitmap, ImageError>('tooLarge');
        }
        return ok(image);
    });
}

/**
 * Reads and decodes an image file.
 * @param file The file to load.
 * @returns The image, or an error if the file is not a supported image, is damaged, or is too large.
 */
export function loadImage(file: File): ResultAsync<LoadedImage, ImageError> {
    if (!hasAcceptedExtension(file.name)) {
        log.warn('The image is not supported.', file.type);
        return errAsync('unsupported');
    }

    // The extension proves nothing: decoding fails if the content is not an image.
    return ResultAsync.fromPromise(file.arrayBuffer(), (error): ImageError => {
        log.error('The file of the image cannot be read.', error);
        return 'unreadable';
    })
        .map(content => new Blob([content], { type: file.type }))
        .andThen(content =>
            decodeImage(content).map(bitmap => {
                const { height, width } = bitmap;
                log.info(`Image loaded: ${content.type}, ${width} × ${height}, ${formatFileSize(content.size)}.`);
                return { bitmap, file: content };
            }),
        );
}
