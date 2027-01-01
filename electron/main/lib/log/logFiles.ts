import { readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { ResultAsync } from 'neverthrow';

/** Number of files that are kept, including the current one. */
const MAX_LOG_COUNT = 10;

/** The names given by `getLogName`. The other files of the folder are never removed. */
const LOG_NAME = /^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.log$/;

/**
 * Gives the name of the file of a start of the app. In alphabetical order, the files are also in chronological order.
 * @param date When the app was started.
 * @returns The name, such as 2027-01-31_12-30-45.log.
 */
export function getLogName(date: Date): string {
    const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()];
    const time = [date.getHours(), date.getMinutes(), date.getSeconds()];
    const [dayText, timeText] = [day, time].map(parts => parts.map(part => part.toString().padStart(2, '0')).join('-'));
    return `${dayText}_${timeText}.log`;
}

/**
 * Removes the oldest files, so that they do not pile up.
 * @param folder The folder that contains the files.
 * @returns Nothing, or the reason why they are not removed.
 */
export function removeOldLogs(folder: string): ResultAsync<void, unknown> {
    return ResultAsync.fromPromise(readdir(folder), (error): unknown => error)
        .andThen(names => {
            const oldNames = names
                .filter(name => LOG_NAME.test(name))
                .sort()
                .slice(0, -MAX_LOG_COUNT);
            const removals = oldNames.map(async name => {
                await rm(path.join(folder, name), { force: true });
            });
            return ResultAsync.fromPromise(Promise.all(removals), (error): unknown => error);
        })
        .map(() => undefined);
}
