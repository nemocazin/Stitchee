import { app, BrowserWindow, protocol, net, ipcMain, screen } from 'electron';
import path from 'node:path';
import started from 'electron-squirrel-startup';
import { pathToFileURL } from 'node:url';
import { initializeLogging } from './lib/log';
import { pingChannel } from './ipc/channels/pingChannel';
import { lifesignChannel } from './ipc/channels/lifesignChannel';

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
 * Registers all IPC channels with the main process.
 * Each channel is defined in the `src/main/ipc/channels` directory and should have a corresponding register function.
 * This function is called in the main process when the app is ready to set up all IPC channels before creating the main window.
 */
function registerIpcChannels() {
    pingChannel.register(ipcMain);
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

    // Fill the screen when it is too small for the default size (e.g. a 1080p screen with a taskbar).
    const { width, height } = screen.getPrimaryDisplay().workAreaSize;
    if (width < WINDOW_WIDTH || height < WINDOW_HEIGHT) {
        mainWindow.maximize();
    }

    // and load the index.html of the app.
    if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
        mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
        mainWindow.webContents.openDevTools({ mode: 'detach' });
    } else {
        mainWindow.loadURL('app://-/index.html');
    }

    return mainWindow;
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
    registerIpcChannels();
    if (!MAIN_WINDOW_VITE_DEV_SERVER_URL) {
        registerAppProtocol();
    }
    const mainWindow = createMainWindow();

    // TODO: REMOVE TEST - Send a lifesign message to the renderer every 5 seconds to demonstrate main-to-renderer IPC.
    setInterval(() => {
        lifesignChannel.send(mainWindow, { lifesign: 'ok' });
    }, 5000);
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
