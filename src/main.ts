import { app, BrowserWindow, nativeTheme } from 'electron';
import path from 'path';
import { registerIpcHandlers } from './main/ipc-handlers';

// Handle creating/removing shortcuts on Windows when installing/uninstalling.


/**
 * These constants are injected by the Vite plugin for Electron Forge.
 * They are defined in the vite.config.ts or by the plugin internally.
 */
declare const MAIN_WINDOW_VITE_DEV_SERVER_URL: string;
declare const MAIN_WINDOW_VITE_NAME: string;

const createWindow = () => {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 600, // Standard height to allow seeing search results
    show: false, // Don't show until ready (prevents flashing)
    frame: false, // Frameless for custom UI
    transparent: true, // Required for transparency/vibrancy
    vibrancy: 'under-window', // 'hud', 'under-window', 'popover' - 'under-window' is standard for blurred backgrounds
    visualEffectState: 'active', // Keep vibrancy active even when window is not focused
    backgroundColor: '#00000000', // Fully transparent background
    hasShadow: true,
    // titleBarStyle: 'hidden',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      sandbox: false, // Sometimes needed for certain features, but try to keep it secure if possible
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Set the theme source to dark
  nativeTheme.themeSource = 'dark';

  // Load the app
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`));
  }

  // Graceful showing
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    // mainWindow.webContents.openDevTools(); // Uncomment for debugging
  });
};

// Register IPC handlers
registerIpcHandlers();

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
app.on('ready', createWindow);

// Quit when all windows are closed, except on macOS.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
