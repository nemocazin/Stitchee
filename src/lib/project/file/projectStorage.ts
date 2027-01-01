import { err, errAsync, ok, ResultAsync } from 'neverthrow';
import { isInApp } from '$lib/shared/isInApp';
import { log } from '$lib/shared/log';

type Ipc = typeof window.ipc;
type OpenResponse = Awaited<ReturnType<Ipc['openProject']>>;
type SaveResponse = Awaited<ReturnType<Ipc['saveProject']>>;

/** A file that is not read or written, or a user who has given up. */
type FailedResponse = Extract<OpenResponse, { status: 'canceled' | 'failed' }>;

/** A project to write in a file. */
export type SaveRequest = Parameters<Ipc['saveProject']>[0];

/** What is read from a file. */
export type OpenedFile = Exclude<OpenResponse, FailedResponse>;

/** Where a project is saved. */
export type FileLocation = OpenedFile['location'];

/** Reason why a file is not read or written. Its name is not always known. */
export type StorageError = FailedResponse | { name: undefined; status: 'failed' };

const UNKNOWN_ERROR: StorageError = { name: undefined, status: 'failed' };

/**
 * Asks the app to use a file.
 * @param sendRequest Sends the request.
 * @returns The response, or the reason why the file is not used.
 */
function useFile<Response extends { status: 'opened' | 'saved' }>(
    sendRequest: () => Promise<FailedResponse | Response>,
): ResultAsync<Response, StorageError> {
    if (!isInApp()) {
        return errAsync(UNKNOWN_ERROR);
    }
    return ResultAsync.fromPromise(sendRequest(), error => {
        log.error('The app does not answer.', error);
        return UNKNOWN_ERROR;
    }).andThen(response => {
        if (response.status === 'canceled' || response.status === 'failed') {
            return err<Response, StorageError>(response);
        }
        return ok<Response, StorageError>(response);
    });
}

/**
 * Writes a project in a file.
 * @param request The project, and the file to replace. Without one, the user chooses it.
 * @returns Where the project is saved, or the reason why it is not.
 */
export function writeProjectFile(request: SaveRequest): ResultAsync<FileLocation, StorageError> {
    return useFile<Exclude<SaveResponse, FailedResponse>>(async () => await window.ipc.saveProject(request)).map(
        ({ location }) => location,
    );
}

/**
 * Lets the user choose a file, then reads it.
 * @returns The content of the file, or the reason why there is none.
 */
export function readProjectFile(): ResultAsync<OpenedFile, StorageError> {
    return useFile<OpenedFile>(async () => await window.ipc.openProject(undefined));
}
