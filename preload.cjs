const { contextBridge, ipcRenderer } = require('electron');
const fs = require('fs');
const path = require('path');

contextBridge.exposeInMainWorld('electronAPI', {
  openFolderDialog: () => ipcRenderer.invoke('dialog:openFolder'),
  openFileDialog: () => ipcRenderer.invoke('dialog:openFile'),
  saveFileDialog: (defaultName) => ipcRenderer.invoke('dialog:saveFile', defaultName),
  showInFolder: (filePath) => ipcRenderer.invoke('file:showInFolder', filePath),
  convertFile: (inputPath, outputPath) => ipcRenderer.invoke('file:convert', inputPath, outputPath),
  combineFiles: (inputPaths, outputPath) => ipcRenderer.invoke('file:combine', inputPaths, outputPath),
  deleteFile: (filePath) => ipcRenderer.invoke('file:delete', filePath),
  renameFile: (filePath, newName) => ipcRenderer.invoke('file:rename', filePath, newName),
  duplicateFile: (filePath) => ipcRenderer.invoke('file:duplicate', filePath),
  loadFavorites: () => ipcRenderer.invoke('favorites:load'),
  addFavorite: (filePath) => ipcRenderer.invoke('favorites:add', filePath),
  removeFavorite: (filePath) => ipcRenderer.invoke('favorites:remove', filePath),
  toggleFavorite: (filePath) => ipcRenderer.invoke('favorites:toggle', filePath),
  addRecentItem: (itemPath, type) => ipcRenderer.invoke('recent:add', itemPath, type),
  quitApp: () => ipcRenderer.send('app:quit'),
  scanFolder: (folderPath) => {
    const files = fs.readdirSync(folderPath);
    return files
      .filter(file => /\.(mp4|webm|mkv|png|jpg|jpeg|gif|mp3|wav|ogg|flac|m4a|aac)$/i.test(file))
      .map(file => {
        if (/\.(mp4|webm|mkv)$/i.test(file)) return { name: file, path: path.join(folderPath, file), type: 'video' };
        if (/\.(mp3|wav|ogg|flac|m4a|aac)$/i.test(file)) return { name: file, path: path.join(folderPath, file), type: 'audio' };
        return { name: file, path: path.join(folderPath, file), type: 'image' };
      });
  },
  onMenuCommand: (callback) => {
    const openFolderHandler = () => callback('openFolder');
    const openFilesHandler = () => callback('openFiles');
    const convertFileHandler = () => callback('convertFile');
    const combineFilesHandler = () => callback('combineFiles');
    const openFavoritesHandler = () => callback('openFavorites');
    const preferencesHandler = () => callback('preferences');
    const openRecentHandler = (event, itemPath, type) => callback('openRecent', itemPath, type);
    
    ipcRenderer.on('menu:openFolder', openFolderHandler);
    ipcRenderer.on('menu:openFiles', openFilesHandler);
    ipcRenderer.on('menu:convertFile', convertFileHandler);
    ipcRenderer.on('menu:combineFiles', combineFilesHandler);
    ipcRenderer.on('menu:openFavorites', openFavoritesHandler);
    ipcRenderer.on('menu:preferences', preferencesHandler);
    ipcRenderer.on('menu:openRecent', openRecentHandler);
    
    // Return cleanup function
    return () => {
      ipcRenderer.removeListener('menu:openFolder', openFolderHandler);
      ipcRenderer.removeListener('menu:openFiles', openFilesHandler);
      ipcRenderer.removeListener('menu:convertFile', convertFileHandler);
      ipcRenderer.removeListener('menu:combineFiles', combineFilesHandler);
      ipcRenderer.removeListener('menu:openFavorites', openFavoritesHandler);
      ipcRenderer.removeListener('menu:preferences', preferencesHandler);
      ipcRenderer.removeListener('menu:openRecent', openRecentHandler);
    };
  }
});
