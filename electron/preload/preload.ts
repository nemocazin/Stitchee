// See the Electron documentation for details on how to use preload scripts:
// https://www.electronjs.org/docs/latest/tutorial/process-model#preload-scripts

// This file exposes the Electron APIs to the renderer process.
// You don't need to change this file to add new IPC channels. (see electron/preload/ipc/api.ts)

import { contextBridge } from 'electron';
import { ipcApi } from './ipc/api';

// Lets the page write in the logs of the app.
import 'electron-log/preload';

// Extend the global Window interface to include the IPC API.
// This has to be an interface: a type cannot extend an existing one.
declare global {
    interface Window {
        ipc: typeof ipcApi;
    }
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
    try {
        contextBridge.exposeInMainWorld('ipc', ipcApi);
    } catch (error) {
        console.error(error);
    }
} else {
    Object.assign(window, {
        ipc: ipcApi,
    });
}
