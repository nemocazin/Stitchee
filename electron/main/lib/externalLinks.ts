import { shell, type BrowserWindow } from 'electron';

/**
 * Opens the links to websites in the browser of the user, instead of a new window of the app.
 * @param window The window that contains the links.
 */
export function openLinksInBrowser(window: BrowserWindow): void {
    window.webContents.setWindowOpenHandler(({ url }) => {
        // Other protocols could run something on the computer.
        if (new URL(url).protocol === 'https:') {
            shell.openExternal(url);
        }
        return { action: 'deny' };
    });
}
