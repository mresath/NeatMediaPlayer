import { useEffect } from 'react';
import { X } from 'lucide-react';

type PreferencesModalProps = {
  startInFullscreen: boolean;
  quitKey: string;
  onClose: () => void;
  onToggleFullscreen: (checked: boolean) => void;
  onQuitKeyChange: (key: string) => void;
};

export function PreferencesModal({ startInFullscreen, quitKey, onClose, onToggleFullscreen, onQuitKeyChange }: PreferencesModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-(--radius-card) border border-border bg-surface p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Preferences</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-foreground-muted transition hover:bg-surface-elevated hover:text-foreground"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-sm text-foreground select-none">Start in Fullscreen</span>
            <input
              type="checkbox"
              checked={startInFullscreen}
              onChange={(e) => onToggleFullscreen(e.target.checked)}
              className="h-4 w-4 cursor-pointer rounded border-border bg-surface-elevated text-primary focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
            />
          </label>
          
          <label className="flex items-center justify-between">
            <span className="text-sm text-foreground select-none">Quit Key</span>
            <input
              type="text"
              value={quitKey}
              onChange={(e) => {
                const key = e.target.value.slice(-1).toLowerCase();
                if (key && /^[a-z]$/.test(key)) {
                  onQuitKeyChange(key);
                }
              }}
              maxLength={1}
              className="w-12 rounded-md border border-border bg-surface-elevated px-2 py-1 text-center text-sm text-foreground focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
            />
          </label>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-foreground transition hover:bg-primary-hover"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
