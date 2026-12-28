import { ipcRenderer } from 'electron';

/**
 * This function creates a bidirectional IPC channel API for the renderer process.
 * It takes the channel name as an argument and returns a function that can be used to send requests to the main process.
 * The returned function uses ipcRenderer.invoke to send the request and await the response.
 * @param channelName The name of the IPC channel to communicate with.
 * @returns A function that takes a request object and returns a promise that resolves to the response from the main process.
 */
export function createIpcChannelBidirectionalApi<ChannelName extends string, Request, Response>(
    channelName: ChannelName,
) {
    return async (request: Request): Promise<Response> => {
        return await ipcRenderer.invoke(channelName, request);
    };
}

/**
 * This function creates a main-to-renderer IPC channel API for the renderer process.
 * It takes the channel name as an argument and returns a function that can be used to listen for messages from the main process.
 * The returned function takes a callback that will be called with the payload whenever a message is received on the specified channel.
 * It also returns a cleanup function that can be called to remove the listener when it's no longer needed.
 * @param channelName The name of the IPC channel to listen to for messages from the main process.
 * @returns A function that takes a callback and returns a cleanup function.
 */
export function createIpcChannelMainToRendererApi<ChannelName extends string, Payload>(channelName: ChannelName) {
    return (callback: (payload: Payload) => void): (() => void) => {
        const listener = (_event: Electron.IpcRendererEvent, payload: Payload): void => {
            callback(payload);
        };

        ipcRenderer.on(channelName, listener);

        return (): void => {
            ipcRenderer.off(channelName, listener);
        };
    };
}
