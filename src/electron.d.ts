export interface MediaItem {
  name: string;
  path: string;
  type: 'video' | 'image' | 'audio';
}

declare global {
  interface Window {
    electronAPI: {
      openFolderDialog: () => Promise<string | null>;
      openFileDialog: () => Promise<string[] | null>;
      saveFileDialog: (defaultName: string) => Promise<string | null>;
      showInFolder: (filePath: string) => Promise<void>;
      convertFile: (inputPath: string, outputPath: string) => Promise<{ success: boolean; error?: string }>;
      combineFiles: (inputPaths: string[], outputPath: string) => Promise<{ success: boolean; error?: string }>;
      deleteFile: (filePath: string) => Promise<{ success: boolean; error?: string }>;
      renameFile: (filePath: string, newName: string) => Promise<{ success: boolean; newPath?: string; error?: string }>;
      duplicateFile: (filePath: string) => Promise<{ success: boolean; newPath?: string; error?: string }>;
      loadFavorites: () => Promise<string[]>;
      addFavorite: (filePath: string) => Promise<{ success: boolean }>;
      removeFavorite: (filePath: string) => Promise<{ success: boolean }>;
      toggleFavorite: (filePath: string) => Promise<{ success: boolean; isFavorite: boolean }>;
      addRecentItem: (itemPath: string, type: 'file' | 'folder') => Promise<void>;
      quitApp: () => void;
      scanFolder: (folderPath: string) => MediaItem[];
      onMenuCommand: (callback: (command: 'openFolder' | 'openFiles' | 'convertFile' | 'combineFiles' | 'openFavorites' | 'preferences' | 'openRecent', arg1?: string, arg2?: string) => void) => () => void;
    };
  }
}
