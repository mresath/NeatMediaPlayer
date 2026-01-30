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
      showInFolder: (filePath: string) => Promise<void>;
      scanFolder: (folderPath: string) => MediaItem[];
      onMenuCommand: (callback: (command: 'openFolder' | 'openFiles') => void) => () => void;
    };
  }
}
