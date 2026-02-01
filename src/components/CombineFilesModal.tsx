import { useState, useCallback, useEffect } from 'react';
import { X, FilePlus, FileOutput, Trash2 } from 'lucide-react';
import type { MediaItem } from '../electron';

type CombineFilesModalProps = {
  initialFile: MediaItem | null;
  onClose: () => void;
  onCombine: (outputPath: string) => void;
};

const OUTPUT_FORMATS = [
  { value: 'mp4', label: 'MP4 Video', type: 'video' },
  { value: 'webm', label: 'WebM Video', type: 'video' },
  { value: 'mkv', label: 'MKV Video', type: 'video' },
  { value: 'mpeg', label: 'MPEG Video', type: 'video' },
  { value: 'mp3', label: 'MP3 Audio', type: 'audio' },
  { value: 'wav', label: 'WAV Audio', type: 'audio' },
  { value: 'ogg', label: 'OGG Audio', type: 'audio' },
  { value: 'flac', label: 'FLAC Audio', type: 'audio' },
  { value: 'm4a', label: 'M4A Audio', type: 'audio' },
  { value: 'aac', label: 'AAC Audio', type: 'audio' },
];

export function CombineFilesModal({ initialFile, onClose, onCombine }: CombineFilesModalProps) {
  const [inputFiles, setInputFiles] = useState<MediaItem[]>(initialFile ? [initialFile] : []);
  const [outputFormat, setOutputFormat] = useState('mp4');
  const [combining, setCombining] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const fileType = inputFiles.length > 0 ? inputFiles[0].type : null;

  useEffect(() => {
    // Set default output format based on first file type
    if (inputFiles.length > 0) {
      if (inputFiles[0].type === 'video') setOutputFormat('mp4');
      else if (inputFiles[0].type === 'audio') setOutputFormat('mp3');
    }
  }, [inputFiles]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !combining) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, combining]);

  // Filter formats based on file type
  const availableFormats = fileType
    ? OUTPUT_FORMATS.filter((format) => format.type === fileType)
    : OUTPUT_FORMATS;

  const handleAddFiles = useCallback(async () => {
    if (!window.electronAPI) return;
    try {
      const paths = await window.electronAPI.openFileDialog();
      if (paths && paths.length > 0) {
        const newFiles: MediaItem[] = paths.map(path => {
          const name = path.split(/[\\/]/).pop() || path;
          let type: 'video' | 'image' | 'audio';
          if (/\.(mp4|webm|mkv|mpeg|m4v)$/i.test(name)) type = 'video';
          else if (/\.(mp3|wav|ogg|flac|m4a|aac)$/i.test(name)) type = 'audio';
          else type = 'image';
          return { name, path, type };
        });

        // Validate that all files are the same type
        if (inputFiles.length > 0) {
          const firstType = inputFiles[0].type;
          const allSameType = newFiles.every(file => file.type === firstType);
          if (!allSameType) {
            setError(`All files must be ${firstType} files`);
            return;
          }
        } else {
          // Check if newly selected files are all the same type
          const firstType = newFiles[0].type;
          const allSameType = newFiles.every(file => file.type === firstType);
          if (!allSameType) {
            setError('All files must be the same type (all video or all audio)');
            return;
          }
        }

        setError(null);
        setInputFiles(prev => [...prev, ...newFiles]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to select files');
    }
  }, [inputFiles]);

  const handleRemoveFile = useCallback((index: number) => {
    setInputFiles(prev => prev.filter((_, i) => i !== index));
  }, []);

  const handleCombine = useCallback(async () => {
    if (inputFiles.length < 2 || !window.electronAPI) return;
    
    setError(null);
    setSuccess(false);
    setCombining(true);
    setProgress(0);

    try {
      const defaultName = `combined.${outputFormat}`;
      
      const outputPath = await window.electronAPI.saveFileDialog(defaultName);
      if (!outputPath) {
        setCombining(false);
        return;
      }

      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress((prev) => Math.min(prev + 10, 90));
      }, 300);

      const inputPaths = inputFiles.map(file => file.path);
      const result = await window.electronAPI.combineFiles(inputPaths, outputPath);
      
      clearInterval(progressInterval);
      setProgress(100);
      
      if (result.success) {
        setSuccess(true);
        onCombine(outputPath);
        setTimeout(() => onClose(), 1500);
      } else {
        setError(result.error || 'Combination failed');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Combination failed');
    } finally {
      setCombining(false);
    }
  }, [inputFiles, outputFormat, onCombine, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-(--radius-card) border border-border bg-surface p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Combine Files</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-foreground-muted transition hover:bg-surface-elevated hover:text-foreground"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-md border border-danger-border bg-danger-bg px-3 py-2 text-sm text-danger">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-md border border-green-500/20 bg-green-500/10 px-3 py-2 text-sm text-green-400">
            Combination completed successfully!
          </div>
        )}

        {combining && (
          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-foreground-muted">Combining...</span>
              <span className="text-foreground">{progress}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
              <div 
                className="h-full bg-primary transition-all duration-300 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                <FilePlus className="h-4 w-4" />
                Input Files ({inputFiles.length})
              </label>
              <button
                type="button"
                onClick={handleAddFiles}
                disabled={combining}
                className="rounded-md border border-border bg-surface-elevated px-3 py-1.5 text-xs text-foreground-muted transition hover:bg-surface hover:text-foreground disabled:opacity-50"
              >
                Add Files
              </button>
            </div>
            {inputFiles.length === 0 ? (
              <div className="rounded-md border border-dashed border-border bg-surface-elevated px-3 py-6 text-center text-sm text-foreground-muted">
                No files selected. Click "Add Files" to start.
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto rounded-md border border-border bg-surface-elevated p-2">
                {inputFiles.map((file, index) => (
                  <div key={index} className="flex items-center gap-2 rounded bg-surface px-2 py-1.5">
                    <span className="flex-1 truncate text-xs text-foreground">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveFile(index)}
                      disabled={combining}
                      className="text-foreground-muted hover:text-danger transition disabled:opacity-50"
                      aria-label="Remove file"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
              <FileOutput className="h-4 w-4" />
              Output Format
            </label>
            <select
              value={outputFormat}
              onChange={(e) => setOutputFormat(e.target.value)}
              disabled={combining || inputFiles.length === 0}
              className="w-full rounded-md border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground transition focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
            >
              {availableFormats.map((format) => (
                <option key={format.value} value={format.value}>
                  {format.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={combining}
            className="rounded-md border border-border bg-surface-elevated px-4 py-2 text-sm font-medium text-foreground-muted transition hover:bg-surface hover:text-foreground disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleCombine}
            disabled={inputFiles.length < 2 || combining}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-foreground transition hover:bg-primary-hover disabled:opacity-50"
          >
            {combining ? 'Combining...' : 'Combine'}
          </button>
        </div>
      </div>
    </div>
  );
}
