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
      scanFolder: (folderPath: string) => MediaItem[];
      onMenuCommand: (callback: (command: 'openFolder' | 'openFiles' | 'convertFile' | 'preferences') => void) => () => void;
    };
  }
}
