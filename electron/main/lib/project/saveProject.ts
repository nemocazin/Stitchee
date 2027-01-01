import path from 'node:path';
import { dialog, type BrowserWindow } from 'electron';
import { err, ok, okAsync, ResultAsync } from 'neverthrow';
import {
    allowPath,
    getLocation,
    isPathAllowed,
    PROJECT_EXTENSION,
    PROJECT_FILTERS,
    type FileLocation,
    type ProjectFileError,
} from './projectLocation';
import { replaceFile } from './replaceFile';

/**
 * A project to save.
 * @property data The content of the file.
 * @property name The suggested name of the file, without its extension.
 * @property path The file to replace, or undefined to let the user choose where to save.
 */
export type ProjectToSave = {
    data: Uint8Array;
    name: string;
    path: string | undefined;
};

/**
 * Lets the user choose where to save a project.
 * @param window The window of the app, which is blocked while the user chooses.
 * @param name The suggested name, without its extension.
 * @returns The path of the file, or an error if the user gives up.
 */
function chooseSavePath(window: BrowserWindow | null, name: string): ResultAsync<string, ProjectFileError> {
    const options = { defaultPath: `${name}.${PROJECT_EXTENSION}`, filters: PROJECT_FILTERS };
    let choice: Promise<Electron.SaveDialogReturnValue>;
    if (window) {
        choice = dialog.showSaveDialog(window, options);
    } else {
        choice = dialog.showSaveDialog(options);
    }

    return ResultAsync.fromSafePromise(choice).andThen(({ canceled, filePath }) => {
        if (canceled || filePath === '') {
            return err<string, ProjectFileError>({ status: 'canceled' });
        }
        // Some systems do not add the extension by themselves.
        if (path.extname(filePath).toLowerCase() !== `.${PROJECT_EXTENSION}`) {
            return ok<string, ProjectFileError>(`${filePath}.${PROJECT_EXTENSION}`);
        }
        return ok<string, ProjectFileError>(filePath);
    });
}

/**
 * Gives the file in which a project must be saved.
 * @param window The window of the app, which is blocked while the user chooses.
 * @param project The project to save.
 * @returns The path of its file, or the one chosen by the user if it has none.
 */
function getSavePath(
    window: BrowserWindow | null,
    { name, path: filePath }: ProjectToSave,
): ResultAsync<string, ProjectFileError> {
    if (filePath !== undefined && isPathAllowed(filePath)) {
        return okAsync(filePath);
    }
    return chooseSavePath(window, name);
}

/**
 * Saves a project.
 * @param window The window of the app, which is blocked while the user chooses.
 * @param project The project to save.
 * @returns Where the project is saved, or the reason why it is not.
 */
export function saveProject(
    window: BrowserWindow | null,
    project: ProjectToSave,
): ResultAsync<FileLocation, ProjectFileError> {
    return getSavePath(window, project).andThen(filePath => {
        const location = getLocation(filePath);

        return replaceFile(filePath, project.data)
            .map(() => {
                allowPath(filePath);
                return location;
            })
            .mapErr((error): ProjectFileError => {
                console.error('The project cannot be saved.', error);
                return { name: location.name, status: 'failed' };
            });
    });
}
