import type { BrowserWindow, IpcMain, IpcMainInvokeEvent } from 'electron';

/**
 * This function returns an object representing a bidirectional IPC channel.
 * The object includes the channel name and a register function that takes an IpcMain instance and
 * sets up the handler for the channel.
 * @param name The name of the IPC channel.
 * @param handler The function that will handle incoming requests on this channel.
 * It receives the event and the request data, and should return a response.
 * @returns An object containing the channel name and a register function to set up the handler.
 */
export function createIpcChannelBidirectional<ChannelName extends string, Request, Response>(
    name: ChannelName,
    handler: (event: IpcMainInvokeEvent, request: Request) => Promise<Response> | Response,
): {
    name: ChannelName;
    register: (ipcMain: IpcMain) => void;
} {
    return {
        name,
        register: (ipcMain: IpcMain) => {
            ipcMain.handle(name, handler);
        },
    };
}

/**
 * This function returns an object representing a main-to-renderer IPC channel.
 * The object includes the channel name and a send function that can be used to send messages to the renderer process.
 * @param name The name of the IPC channel.
 * @returns An object containing the channel name and a send function to send messages to the renderer process.
 */
export function createIpcChannelMainToRenderer<ChannelName extends string, Payload>(
    name: ChannelName,
): {
    name: ChannelName;
    send: (window: BrowserWindow, payload: Payload) => void;
} {
    return {
        name,
        send: (window: BrowserWindow, payload: Payload) => {
            window.webContents.send(name, payload);
        },
    };
}
