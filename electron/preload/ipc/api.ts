import { createIpcChannelBidirectionalApi, createIpcChannelMainToRendererApi } from './lib/channel';
import type {
    OpenProjectChannelName,
    OpenProjectRequest,
    OpenProjectResponse,
} from '../../main/ipc/channels/openProjectChannel';
import type {
    SaveProjectChannelName,
    SaveProjectRequest,
    SaveProjectResponse,
} from '../../main/ipc/channels/saveProjectChannel';
import type { WindowCloseChannelName, WindowClosePayload } from '../../main/ipc/channels/windowCloseChannel';

/**
 * This object defines the IPC API that will be exposed to the renderer process via the preload script.
 * @property onWindowClose Calls a function when the user closes the window, and returns how to stop.
 * @property openProject Lets the user choose a project, then reads it. Its request is always undefined.
 * @property saveProject Saves a project, in a file chosen by the user.
 */
export const ipcApi = {
    onWindowClose: createIpcChannelMainToRendererApi<WindowCloseChannelName, WindowClosePayload>('window:close'),
    openProject: createIpcChannelBidirectionalApi<OpenProjectChannelName, OpenProjectRequest, OpenProjectResponse>(
        'project:open',
    ),
    saveProject: createIpcChannelBidirectionalApi<SaveProjectChannelName, SaveProjectRequest, SaveProjectResponse>(
        'project:save',
    ),
};
