import { app, BrowserWindow, ipcMain, protocol, net, screen } from 'electron';
import path from 'node:path';
import started from 'electron-squirrel-startup';
import { pathToFileURL } from 'node:url';
import { openProjectChannel } from './ipc/channels/openProjectChannel';
import { saveProjectChannel } from './ipc/channels/saveProjectChannel';
import { windowCloseChannel } from './ipc/channels/windowCloseChannel';
import { openLinksInBrowser } from './lib/externalLinks';
import { initializeLogging } from './lib/log/initializeLogging';

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
    app.quit();
}

// Size the layout of the app is designed for
const WINDOW_WIDTH = 1920;
const WINDOW_HEIGHT = 1080;

// Custom protocol scheme for loading renderer files in production
protocol.registerSchemesAsPrivileged([
    {
        scheme: 'app',
        privileges: {
            standard: true,
            secure: true,
            supportFetchAPI: true,
            corsEnabled: true,
            stream: true,
        },
    },
]);

initializeLogging();

/**
 * Registers the custom 'app' protocol to serve the renderer files in production mode.
 * It maps requests to the corresponding files in the renderer directory.
 * This allows us to load the renderer files using the 'app://' protocol instead of 'file://',
 * which is necessary for proper functioning of the app in production.
 */
function registerAppProtocol() {
    protocol.handle('app', async request => {
        const url = new URL(request.url);
        let pathname = decodeURIComponent(url.pathname);

        if (pathname === '/') {
            pathname = '/index.html';
        } else if (pathname.endsWith('/')) {
            pathname += 'index.html';
        } else if (!path.extname(pathname)) {
            pathname += '/index.html';
        }

        const rendererRoot = path.join(import.meta.dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}`);
        const filePath = path.normalize(path.join(rendererRoot, pathname));

        if (!filePath.startsWith(path.normalize(rendererRoot))) {
            return new Response('Forbidden', { status: 403 });
        }

        return await net.fetch(pathToFileURL(filePath).toString());
    });
}

/**
 * Creates the main application window and loads the appropriate URL based on the environment (development or production).
 * In development mode, it loads the Vite dev server URL and opens the DevTools.
 * In production mode, it loads the 'app://' URL which serves the built renderer files.
 *
 * @returns The created BrowserWindow instance representing the main application window.
 */
function createMainWindow(): BrowserWindow {
    // Create the browser window.
    const mainWindow = new BrowserWindow({
        width: WINDOW_WIDTH,
        height: WINDOW_HEIGHT,
        minWidth: 1024,
        minHeight: 720,
        autoHideMenuBar: true,
        webPreferences: {
            preload: path.join(import.meta.dirname, 'preload.js'),
        },
    });

    openLinksInBrowser(mainWindow);

    // The page can keep the window open, to ask what to do with the changes that are not saved.
    mainWindow.on('close', () => {
        windowCloseChannel.send(mainWindow, undefined);
    });

    // Fill the screen when it is too small for the default size (e.g. a 1080p screen with a taskbar).
    const { width, height } = screen.getPrimaryDisplay().workAreaSize;
    if (width < WINDOW_WIDTH || height < WINDOW_HEIGHT) {
        mainWindow.maximize();
    }

    // and load the app.
    if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
        mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
        mainWindow.webContents.openDevTools({ mode: 'detach' });
    } else {
        mainWindow.loadURL('app://-/');
    }

    return mainWindow;
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
    if (!MAIN_WINDOW_VITE_DEV_SERVER_URL) {
        registerAppProtocol();
    }
    openProjectChannel.register(ipcMain);
    saveProjectChannel.register(ipcMain);
    createMainWindow();
});

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

app.on('activate', () => {
    // On OS X it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
    }
});
