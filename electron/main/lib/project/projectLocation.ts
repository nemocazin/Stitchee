import path from 'node:path';

/** Extension of the files of the projects, without its dot. */
export const PROJECT_EXTENSION = 'stch';

/** The files shown in the windows that save and open a project. */
export const PROJECT_FILTERS = [{ extensions: [PROJECT_EXTENSION], name: 'Stitchee' }];

/**
 * Where a project is saved.
 * @property name The name of the file, without its extension.
 * @property path The path of the file.
 */
export type FileLocation = {
    name: string;
    path: string;
};

/** Reason why a project is not saved or opened: its file cannot be used, or the user has given up. */
export type ProjectFileError = { name: string; status: 'failed' } | { status: 'canceled' };

// The files that the user has chosen. The page cannot write anywhere else.
const chosenPaths = new Set<string>();

/**
 * Allows the page to replace a file, once the user has chosen it.
 * @param filePath The path of the file.
 */
export function allowPath(filePath: string): void {
    chosenPaths.add(filePath);
}

/**
 * Checks if the page can replace a file.
 * @param filePath The path of the file.
 * @returns True if the user has chosen this file since the app was started.
 */
export function isPathAllowed(filePath: string): boolean {
    return chosenPaths.has(filePath);
}

/**
 * Describes where a project is saved.
 * @param filePath The path of the file.
 * @returns The location.
 */
export function getLocation(filePath: string): FileLocation {
    return { name: path.basename(filePath, path.extname(filePath)), path: filePath };
}
