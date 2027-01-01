import log from 'electron-log/renderer';
import { browser } from '$app/environment';
import { isInApp } from '$lib/shared/isInApp';

// In the app, everything is sent to the main process, which writes it in the file and in the terminal.
// The console of the page is not used, because its errors are also written in the file.
// A browser has no file, so it only shows what goes wrong.
if (browser && isInApp()) {
    log.transports.console.level = false;
} else {
    log.transports.console.level = 'warn';
    log.transports.ipc.level = false;
}

/**
 * Writes what happens in the page in the logs of the app.
 * @details The logs can be shared by the user: they must not contain the names of the images and of the projects.
 */
export { log };

/**
 * Writes the size of a file for the logs.
 * @param bytes The number of bytes.
 * @returns The size in kilobytes, or in megabytes if it is large.
 */
export function formatFileSize(bytes: number): string {
    const kilobytes = bytes / 1000;
    if (kilobytes < 1000) {
        return `${Math.ceil(kilobytes)} KB`;
    }
    return `${(kilobytes / 1000).toFixed(1)} MB`;
}

/**
 * Writes the time spent on something for the logs.
 * @param startTime When it started, as given by `performance.now()`.
 * @returns The time until now, in milliseconds.
 */
export function formatDuration(startTime: number): string {
    return `${Math.round(performance.now() - startTime)} ms`;
}
