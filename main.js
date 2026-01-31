import { app, BrowserWindow, dialog, ipcMain, Menu, shell } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { readFileSync, writeFileSync, existsSync, mkdirSync, unlinkSync, copyFile, rename } from 'node:fs';
import ffmpegPath from 'ffmpeg-static';

const execAsync = promisify(exec);
const copyFileAsync = promisify(copyFile);
const renameAsync = promisify(rename);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

let recentItems = [];
let favorites = [];

function loadRecentItems() {
  try {
    const recentPath = path.join(app.getPath('userData'), 'recent.json');
    if (existsSync(recentPath)) {
      const data = readFileSync(recentPath, 'utf8');
      recentItems = JSON.parse(data);
    }
  } catch (e) {
    recentItems = [];
  }
}

function saveRecentItems() {
  try {
    const userDataPath = app.getPath('userData');
    mkdirSync(userDataPath, { recursive: true });
    const recentPath = path.join(userDataPath, 'recent.json');
    writeFileSync(recentPath, JSON.stringify(recentItems, null, 2));
  } catch (e) {
    console.error('Failed to save recent items:', e);
  }
}

function addRecentItem(itemPath, type) {
  recentItems = recentItems.filter(item => item.path !== itemPath);
  recentItems.unshift({ path: itemPath, type });
  recentItems = recentItems.slice(0, 10);
  saveRecentItems();
}

function loadFavorites() {
  try {
    const favoritesPath = path.join(app.getPath('userData'), 'favorites.json');
    if (existsSync(favoritesPath)) {
      const data = readFileSync(favoritesPath, 'utf8');
      favorites = JSON.parse(data);
    }
  } catch (e) {
    favorites = [];
  }
}

function saveFavorites() {
  try {
    const userDataPath = app.getPath('userData');
    mkdirSync(userDataPath, { recursive: true });
    const favoritesPath = path.join(userDataPath, 'favorites.json');
    writeFileSync(favoritesPath, JSON.stringify(favorites, null, 2));
  } catch (e) {
    console.error('Failed to save favorites:', e);
  }
}

function addFavorite(filePath) {
  if (!favorites.includes(filePath)) {
    favorites.push(filePath);
    saveFavorites();
  }
}

function removeFavorite(filePath) {
  favorites = favorites.filter(f => f !== filePath);
  saveFavorites();
}

function isFavorite(filePath) {
  return favorites.includes(filePath);
}

function createMenu(win) {
  const isMac = process.platform === 'darwin';

  const template = [
    ...(isMac ? [{
      label: app.name,
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' }
      ]
    }] : []),
    {
      label: 'File',
      submenu: [
        {
          label: 'Open Folder...',
          accelerator: 'CmdOrCtrl+O',
          click: () => win.webContents.send('menu:openFolder')
        },
        {
          label: 'Open Files...',
          accelerator: 'CmdOrCtrl+Shift+O',
          click: () => win.webContents.send('menu:openFiles')
        },
        { type: 'separator' },
        {
          label: 'Open Recent',
          submenu: recentItems.length > 0 
            ? [
                ...recentItems.map((item, index) => ({
                  label: `${item.type === 'folder' ? '📁' : '📄'} ${path.basename(item.path)}`,
                  click: () => win.webContents.send('menu:openRecent', item.path, item.type)
                })),
                { type: 'separator' },
                {
                  label: 'Clear Recent',
                  click: () => {
                    recentItems = [];
                    saveRecentItems();
                    const win = BrowserWindow.getFocusedWindow();
                    if (win) createMenu(win);
                  }
                }
              ]
            : [{ label: 'No Recent Items', enabled: false }]
        },
        { type: 'separator' },
        {
          label: 'Open Favorites',
          click: () => win.webContents.send('menu:openFavorites')
        },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        {
          label: 'Preferences...',
          accelerator: 'CmdOrCtrl+,',
          click: () => win.webContents.send('menu:preferences')
        }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Tools',
      submenu: [
        {
          label: 'Convert File...',
          click: () => win.webContents.send('menu:convertFile')
        },
        {
          label: 'Combine Files...',
          click: () => win.webContents.send('menu:combineFiles')
        }
      ]
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        ...(isMac ? [
          { type: 'separator' },
          { role: 'front' },
          { type: 'separator' },
          { role: 'window' }
        ] : [
          { role: 'close' }
        ])
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    backgroundColor: '#0a0a0a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      webSecurity: false, // Necessary to play local video files directly
      sandbox: false,     // Allow preload to use Node fs/path
    },
    icon: path.join(__dirname, 'public', 'icons', 'icon.png'),
  });

  win.once('ready-to-show', () => {
    win.show();
  });

  createMenu(win);

  // Load either dev server or built files
  if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
    win.loadURL('http://localhost:5173');
  } else {
    win.loadFile(path.join(__dirname, 'dist-electron/index.html'));
  }
  
  // Listen for the ready-to-show event and check fullscreen preference
  win.webContents.on('did-finish-load', () => {
    win.webContents.executeJavaScript(`
      localStorage.getItem('nmp-start-fullscreen') === 'true'
    `).then(shouldStartFullscreen => {
      if (shouldStartFullscreen) {
        win.setFullScreen(true);
      }
    }).catch(() => {
      // Ignore localStorage errors in production
    });
  });
}

ipcMain.on('app:quit', () => {
  app.quit();
});

ipcMain.handle('recent:add', (event, itemPath, type) => {
  addRecentItem(itemPath, type);
  const win = BrowserWindow.getFocusedWindow();
  if (win) createMenu(win);
});

ipcMain.handle('dialog:openFolder', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openDirectory', 'createDirectory', 'promptToCreate', 'showHiddenFiles', 'dontAddToRecent'],
    title: 'Select media folder',
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

ipcMain.handle('dialog:openFile', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile', 'multiSelections', 'showHiddenFiles', 'dontAddToRecent'],
    title: 'Select media file(s)',
    filters: [
      { name: 'Media', extensions: ['mp4', 'webm', 'mkv', 'gif', 'mp3', 'wav', 'ogg', 'flac', 'm4a', 'aac'] },
      { name: 'All files', extensions: ['*'] },
    ],
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths;
});

ipcMain.handle('file:showInFolder', async (event, filePath) => {
  shell.showItemInFolder(filePath);
});

ipcMain.handle('file:delete', async (event, filePath) => {
  try {
    if (!existsSync(filePath)) {
      return { success: false, error: 'File not found' };
    }
    unlinkSync(filePath);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('file:rename', async (event, filePath, newName) => {
  try {
    if (!existsSync(filePath)) {
      return { success: false, error: 'File not found' };
    }
    
    const parsedPath = path.parse(filePath);
    const newPath = path.join(parsedPath.dir, newName);
    
    if (existsSync(newPath)) {
      return { success: false, error: 'A file with that name already exists' };
    }
    
    await renameAsync(filePath, newPath);
    return { success: true, newPath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('file:duplicate', async (event, filePath) => {
  try {
    if (!existsSync(filePath)) {
      return { success: false, error: 'File not found' };
    }
    
    const parsedPath = path.parse(filePath);
    let counter = 1;
    let newPath;
    
    do {
      newPath = path.join(parsedPath.dir, `${parsedPath.name} (${counter})${parsedPath.ext}`);
      counter++;
    } while (existsSync(newPath));
    
    await copyFileAsync(filePath, newPath);
    return { success: true, newPath };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('favorites:load', async () => {
  return favorites;
});

ipcMain.handle('favorites:add', async (event, filePath) => {
  addFavorite(filePath);
  return { success: true };
});

ipcMain.handle('favorites:remove', async (event, filePath) => {
  removeFavorite(filePath);
  return { success: true };
});

ipcMain.handle('favorites:toggle', async (event, filePath) => {
  if (isFavorite(filePath)) {
    removeFavorite(filePath);
    return { success: true, isFavorite: false };
  } else {
    addFavorite(filePath);
    return { success: true, isFavorite: true };
  }
});

ipcMain.handle('dialog:saveFile', async (event, defaultName) => {
  const result = await dialog.showSaveDialog({
    title: 'Save converted file',
    defaultPath: defaultName,
    filters: [
      { name: 'Media', extensions: ['mp4', 'webm', 'mkv', 'gif', 'mp3', 'wav', 'ogg', 'flac', 'm4a', 'aac'] },
      { name: 'All files', extensions: ['*'] },
    ],
  });
  if (result.canceled || !result.filePath) return null;
  return result.filePath;
});

ipcMain.handle('file:convert', async (event, inputPath, outputPath) => {
  try {
    // Use the bundled ffmpeg binary from ffmpeg-static
    await execAsync(`"${ffmpegPath}" -i "${inputPath}" "${outputPath}"`);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('file:combine', async (event, inputPaths, outputPath) => {
  try {
    // Create a temporary file list for ffmpeg concat demuxer
    const listFilePath = path.join(app.getPath('temp'), `concat-${Date.now()}.txt`);
    const fileListContent = inputPaths.map(p => `file '${p.replace(/'/g, "'\\''")}'
`).join('');
    writeFileSync(listFilePath, fileListContent, 'utf8');
    
    // Use ffmpeg concat demuxer to combine files
    await execAsync(`"${ffmpegPath}" -f concat -safe 0 -i "${listFilePath}" -c copy "${outputPath}"`);
    
    // Clean up the temporary file list
    try { unlinkSync(listFilePath); } catch (e) { /* ignore */ }
    
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

app.whenReady().then(() => {
  app.name = 'Neat Media Player';
  loadRecentItems();
  loadFavorites();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
