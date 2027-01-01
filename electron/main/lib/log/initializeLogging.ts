import path from 'node:path';
import { app } from 'electron';
import log from 'electron-log/main';
import { getLogName, removeOldLogs } from './logFiles';
import { watchErrors } from './watchErrors';

/**
 * Writes everything that is logged in a file, along with the errors that nothing else handles.
 * @details Each start of the app has its own file, in the folder that the system gives to the app.
 */
export function initializeLogging(): void {
    const folder = app.getPath('logs');
    const filePath = path.join(folder, getLogName(new Date()));
    log.transports.file.resolvePathFn = () => filePath;

    // The rest of the app only uses the console.
    Object.assign(console, log.functions);
    watchErrors();

    // It also creates the file, so that the old ones can be counted.
    console.info(`Stitchee ${app.getVersion()} (Electron ${process.versions.electron}, ${process.platform})`);
    removeOldLogs(folder).mapErr(error => {
        console.error('The old logs cannot be removed.', error);
        return error;
    });
}
