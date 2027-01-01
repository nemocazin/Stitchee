import { BrowserWindow } from 'electron';
import { createIpcChannelBidirectional } from '../lib/channel';
import { openProject, type OpenedProject } from '../../lib/project/openProject';
import type { ProjectFileError } from '../../lib/project/projectLocation';

export type OpenProjectChannelName = 'project:open';

/** Nothing is needed: the user chooses the file. */
export type OpenProjectRequest = undefined;

/** What happened when a project was opened. It is a plain object, since a `Result` cannot be sent to the page. */
export type OpenProjectResponse = ProjectFileError | (OpenedProject & { status: 'opened' });

/** Lets the user choose a project, then reads it. */
export const openProjectChannel = createIpcChannelBidirectional<
    OpenProjectChannelName,
    OpenProjectRequest,
    OpenProjectResponse
>('project:open', async (event): Promise<OpenProjectResponse> => {
    return await openProject(BrowserWindow.fromWebContents(event.sender)).match(
        (project): OpenProjectResponse => ({ ...project, status: 'opened' }),
        error => error,
    );
});
