/**
 * Checks if the page is shown by the app. A browser cannot use the files of the computer.
 * @returns True in the app.
 */
export function isInApp(): boolean {
    return 'ipc' in window;
}
