import log from 'electron-log/main';
import { resolve } from 'path';

/**
 * Initializes logging for the application.
 * Sets up the log file path to include a timestamp in the filename.
 * The log files will be stored in the `logs/` directory.
 */
export function initializeLogging(): void {
    log.initialize();

    // Format date for log file names
    // Example: logs/2023-10-01_12-30-45.log
    const date = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    const dateString =
        `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_` +
        `${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(date.getSeconds())}`;

    log.transports.file.resolvePathFn = () => resolve(`logs/${dateString}.log`);
}
