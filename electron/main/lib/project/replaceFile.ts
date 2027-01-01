import { randomUUID } from 'node:crypto';
import { rename, rm, writeFile } from 'node:fs/promises';
import { errAsync, ResultAsync } from 'neverthrow';

/**
 * Replaces the content of a file.
 * @details The content is first written next to the file, so that the old one is not lost if something goes wrong.
 * @param filePath The path of the file.
 * @param data The new content.
 * @returns Nothing, or the reason why the file is not written.
 */
export function replaceFile(filePath: string, data: Uint8Array): ResultAsync<void, unknown> {
    const temporaryPath = `${filePath}.${randomUUID()}.tmp`;

    return ResultAsync.fromPromise(writeFile(temporaryPath, data, { flush: true }), error => error)
        .andThen(() => ResultAsync.fromPromise(rename(temporaryPath, filePath), error => error))
        .orElse(error => {
            // Remove the new content, and report the first error even if this fails too.
            const removal = ResultAsync.fromPromise(rm(temporaryPath, { force: true }), () => error);
            return removal.andThen(() => errAsync(error));
        });
}
