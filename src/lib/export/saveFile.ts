/** Time after which the memory of a saved file is freed, in milliseconds. */
const RELEASE_DELAY = 60_000;

/**
 * Lets the user save a file. In the app, the window that asks where to save it is opened.
 * @param file The content of the file.
 * @param name The suggested name, with its extension.
 */
export function saveFile(file: Blob, name: string): void {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = name;
    link.click();

    // The file is still being read right after the click.
    setTimeout(() => {
        URL.revokeObjectURL(link.href);
    }, RELEASE_DELAY);
}
