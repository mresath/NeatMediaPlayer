import { useState, useCallback, useEffect } from 'react';
import { X, FileInput, FileOutput } from 'lucide-react';
import type { MediaItem } from '../electron';

type ConvertFileModalProps = {
  initialFile: MediaItem | null;
  onClose: () => void;
  onConvert: (outputPath: string) => void;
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

export function ConvertFileModal({ initialFile, onClose, onConvert }: ConvertFileModalProps) {
  const [inputFile, setInputFile] = useState<MediaItem | null>(initialFile);
  const [outputFormat, setOutputFormat] = useState('mp4');
  const [converting, setConverting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    // Set default output format based on input file type
    if (inputFile) {
      if (inputFile.type === 'video') setOutputFormat('mp4');
      else if (inputFile.type === 'audio') setOutputFormat('mp3');
    }
  }, [inputFile]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !converting) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, converting]);

  // Filter formats based on input file type
  const availableFormats = inputFile
    ? OUTPUT_FORMATS.filter((format) => format.type === inputFile.type)
    : OUTPUT_FORMATS;

  const handleSelectInput = useCallback(async () => {
    if (!window.electronAPI) return;
    try {
      const paths = await window.electronAPI.openFileDialog();
      if (paths && paths.length > 0) {
        const path = paths[0];
        const name = path.split(/[\\/]/).pop() || path;
        let type: 'video' | 'image' | 'audio';
        if (/\.(mp4|webm|mkv|mpeg|m4v)$/i.test(name)) type = 'video';
        else if (/\.(mp3|wav|ogg|flac|m4a|aac)$/i.test(name)) type = 'audio';
        else type = 'image';
        setInputFile({ name, path, type });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to select file');
    }
  }, []);

  const handleConvert = useCallback(async () => {
    if (!inputFile || !window.electronAPI) return;
    
    setError(null);
    setSuccess(false);
    setConverting(true);
    setProgress(0);

    try {
      const inputName = inputFile.name;
      const baseName = inputName.replace(/\.[^.]+$/, '');
      const defaultName = `${baseName}_converted.${outputFormat}`;
      
      const outputPath = await window.electronAPI.saveFileDialog(defaultName);
      if (!outputPath) {
        setConverting(false);
        return;
      }

      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress((prev) => Math.min(prev + 10, 90));
      }, 200);

      const result = await window.electronAPI.convertFile(inputFile.path, outputPath);
      
      clearInterval(progressInterval);
      setProgress(100);
      
      if (result.success) {
        setSuccess(true);
        onConvert(outputPath);
        setTimeout(() => onClose(), 1500);
      } else {
        setError(result.error || 'Conversion failed');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Conversion failed');
    } finally {
      setConverting(false);
    }
  }, [inputFile, outputFormat, onConvert, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-(--radius-card) border border-border bg-surface p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Convert File</h2>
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
            Conversion completed successfully!
          </div>
        )}

        {converting && (
          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="text-foreground-muted">Converting...</span>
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
            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
              <FileInput className="h-4 w-4" />
              Input File
            </label>
            <div className="flex gap-2">
              <div className="flex-1 truncate rounded-md border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground-muted">
                {inputFile ? inputFile.name : 'No file selected'}
              </div>
              <button
                type="button"
                onClick={handleSelectInput}
                className="rounded-md border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground-muted transition hover:bg-surface hover:text-foreground"
              >
                Browse
              </button>
            </div>
          </div>

          <div>
            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
              <FileOutput className="h-4 w-4" />
              Output Format
            </label>
            <select
              value={outputFormat}
              onChange={(e) => setOutputFormat(e.target.value)}
              disabled={converting || !inputFile}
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
            disabled={converting}
            className="rounded-md border border-border bg-surface-elevated px-4 py-2 text-sm font-medium text-foreground-muted transition hover:bg-surface hover:text-foreground disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConvert}
            disabled={!inputFile || converting}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-foreground transition hover:bg-primary-hover disabled:opacity-50"
          >
            {converting ? 'Converting...' : 'Convert'}
          </button>
        </div>
      </div>
    </div>
  );
}
