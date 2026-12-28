import { createIpcChannelBidirectionalApi, createIpcChannelMainToRendererApi } from './lib/channel';
import type { PingChannelName, PingRequest, PingResponse } from '../../main/ipc/channels/pingChannel';
import type { LifesignChannelName, LifesignPayload } from '../../main/ipc/channels/lifesignChannel';

/**
 * This object defines the IPC API that will be exposed to the renderer process via the preload script.
 * It imports the necessary types and channel definitions from the ipc directory and constructs an API object.
 */
export const ipcApi = {
    ping: createIpcChannelBidirectionalApi<PingChannelName, PingRequest, PingResponse>('ping'),
    onLifesign: createIpcChannelMainToRendererApi<LifesignChannelName, LifesignPayload>('lifesign'),
};
