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
      addRecentItem: (itemPath: string, type: 'file' | 'folder') => Promise<void>;
      scanFolder: (folderPath: string) => MediaItem[];
      onMenuCommand: (callback: (command: 'openFolder' | 'openFiles' | 'convertFile' | 'preferences' | 'openRecent', arg1?: string, arg2?: string) => void) => () => void;
    };
  }
}
