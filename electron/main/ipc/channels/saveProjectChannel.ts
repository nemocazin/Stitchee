import { BrowserWindow } from 'electron';
import { createIpcChannelBidirectional } from '../lib/channel';
import type { FileLocation, ProjectFileError } from '../../lib/project/projectLocation';
import { saveProject, type ProjectToSave } from '../../lib/project/saveProject';

export type SaveProjectChannelName = 'project:save';

export type SaveProjectRequest = ProjectToSave;

/** What happened when a project was saved. It is a plain object, since a `Result` cannot be sent to the page. */
export type SaveProjectResponse = ProjectFileError | { location: FileLocation; status: 'saved' };

/** Saves a project, in a file chosen by the user. */
export const saveProjectChannel = createIpcChannelBidirectional<
    SaveProjectChannelName,
    SaveProjectRequest,
    SaveProjectResponse
>('project:save', async (event, request: SaveProjectRequest): Promise<SaveProjectResponse> => {
    return await saveProject(BrowserWindow.fromWebContents(event.sender), request).match(
        (location): SaveProjectResponse => ({ location, status: 'saved' }),
        error => error,
    );
});
