import { readFile } from 'node:fs/promises';
import { dialog, type BrowserWindow } from 'electron';
import { err, ok, ResultAsync } from 'neverthrow';
import { allowPath, getLocation, PROJECT_FILTERS, type FileLocation, type ProjectFileError } from './projectLocation';

/**
 * A project that has been read.
 * @property data The content of the file.
 * @property location Where the file is.
 */
export type OpenedProject = {
    data: Uint8Array;
    location: FileLocation;
};

/**
 * Lets the user choose a project.
 * @param window The window of the app, which is blocked while the user chooses.
 * @returns The path of the file, or an error if the user gives up.
 */
function chooseProject(window: BrowserWindow | null): ResultAsync<string, ProjectFileError> {
    const options: Electron.OpenDialogOptions = { filters: PROJECT_FILTERS, properties: ['openFile'] };
    let choice: Promise<Electron.OpenDialogReturnValue>;
    if (window) {
        choice = dialog.showOpenDialog(window, options);
    } else {
        choice = dialog.showOpenDialog(options);
    }

    return ResultAsync.fromSafePromise(choice).andThen(({ canceled, filePaths: [filePath] }) => {
        if (canceled || filePath === undefined) {
            return err<string, ProjectFileError>({ status: 'canceled' });
        }
        return ok<string, ProjectFileError>(filePath);
    });
}

/**
 * Lets the user choose a project, then reads it.
 * @param window The window of the app, which is blocked while the user chooses.
 * @returns The content of the file, or the reason why there is none.
 */
export function openProject(window: BrowserWindow | null): ResultAsync<OpenedProject, ProjectFileError> {
    return chooseProject(window).andThen(filePath => {
        const location = getLocation(filePath);

        return ResultAsync.fromPromise(readFile(filePath), (error): ProjectFileError => {
            console.error('The project cannot be read.', error);
            return { name: location.name, status: 'failed' };
        }).map(data => {
            allowPath(filePath);
            return { data, location };
        });
    });
}
