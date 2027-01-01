import { err, ok, ResultAsync, type Result } from 'neverthrow';
import {
    FILE_FORMAT,
    FILE_VERSION,
    hasValidCells,
    parseHeader,
    type DecodingError,
    type ProjectHeader,
} from './projectHeader';
import type { ProjectSnapshot } from '$lib/project/patternProject.svelte';
import { log } from '$lib/shared/log';

/** Number of bytes that give the length of the header. */
const LENGTH_SIZE = Uint32Array.BYTES_PER_ELEMENT;

/**
 * Reads everything that comes out of a compression or a decompression.
 * @param content The content to transform.
 * @param transform The compression or the decompression.
 * @returns The new content.
 */
async function transformContent(
    content: Blob,
    transform: CompressionStream | DecompressionStream,
): Promise<ArrayBuffer> {
    return await new Response(content.stream().pipeThrough(transform)).arrayBuffer();
}

/**
 * Creates the content of the file of a project.
 * @details The file is compressed. It contains the length of the header, the header as JSON, the colors of the cells,
 * their stitches, then the original file of the image. Numbers are little-endian, as on all the supported computers.
 * @param project The project to save.
 * @returns The content of the file, or an error if there is not enough memory.
 */
export function encodeProject({
    hasCellEdits,
    pattern,
    recoloring,
    settings,
}: ProjectSnapshot): ResultAsync<Uint8Array, 'outOfMemory'> {
    const { colorIndexes, stitchCodes, ...patternHeader } = pattern;
    const { imageFile, ...settingsHeader } = settings;
    const header: ProjectHeader = {
        format: FILE_FORMAT,
        hasCellEdits,
        imageType: imageFile?.type,
        pattern: patternHeader,
        recoloring,
        settings: settingsHeader,
        version: FILE_VERSION,
    };

    const headerBytes = new TextEncoder().encode(JSON.stringify(header));
    const content = new Blob([
        new Uint32Array([headerBytes.length]),
        headerBytes,
        new Uint16Array(colorIndexes),
        new Uint8Array(stitchCodes),
        imageFile ?? '',
    ]);
    return ResultAsync.fromPromise(transformContent(content, new CompressionStream('gzip')), error => {
        log.error('The project cannot be compressed.', error);
        return 'outOfMemory' as const;
    }).map(bytes => new Uint8Array(bytes));
}

/**
 * Reads the decompressed content of a file.
 * @param content The content.
 * @returns The project, or an error if it cannot be used.
 */
function parseContent(content: ArrayBuffer): Result<ProjectSnapshot, DecodingError> {
    if (content.byteLength < LENGTH_SIZE) {
        return err('damaged');
    }
    const headerEnd = LENGTH_SIZE + (new Uint32Array(content, 0, 1)[0] ?? 0);
    const headerText = new TextDecoder().decode(content.slice(LENGTH_SIZE, headerEnd));

    return parseHeader(headerText).andThen(header => {
        const { hasCellEdits, imageType, recoloring, settings } = header;
        const cellCount = header.pattern.columns * header.pattern.rows;
        const colorsEnd = headerEnd + cellCount * Uint16Array.BYTES_PER_ELEMENT;
        const stitchesEnd = colorsEnd + cellCount;
        if (content.byteLength < stitchesEnd) {
            return err<ProjectSnapshot, DecodingError>('damaged');
        }

        const pattern = {
            ...header.pattern,
            colorIndexes: new Uint16Array(content.slice(headerEnd, colorsEnd)),
            stitchCodes: new Uint8Array(content.slice(colorsEnd, stitchesEnd)),
        };
        if (!hasValidCells(pattern)) {
            return err<ProjectSnapshot, DecodingError>('damaged');
        }

        let imageFile: Blob | undefined;
        if (imageType !== undefined) {
            imageFile = new Blob([content.slice(stitchesEnd)], { type: imageType });
        }
        return ok<ProjectSnapshot, DecodingError>({
            hasCellEdits,
            pattern,
            recoloring,
            settings: { ...settings, fileName: settings.fileName, imageFile },
        });
    });
}

/**
 * Reads the content of the file of a project.
 * @param data The content of the file.
 * @returns The project, or an error if the file is damaged or comes from a newer version of the app.
 */
export function decodeProject(data: Uint8Array): ResultAsync<ProjectSnapshot, DecodingError> {
    // The compression contains a checksum, so a file that has been altered is refused here.
    return ResultAsync.fromPromise(
        transformContent(new Blob([new Uint8Array(data)]), new DecompressionStream('gzip')),
        (error): DecodingError => {
            log.warn('The project cannot be decompressed.', error);
            return 'damaged';
        },
    ).andThen(parseContent);
}
