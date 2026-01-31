import { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';

type RenameModalProps = {
  currentName: string;
  onClose: () => void;
  onRename: (newName: string) => void;
};

export function RenameModal({ currentName, onClose, onRename }: RenameModalProps) {
  const [newName, setNewName] = useState(currentName);

   const handleSubmit = useCallback(() => {
    if (newName && newName !== currentName) {
      onRename(newName);
      onClose();
    }
  }, [newName, currentName, onRename, onClose]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Enter') {
        handleSubmit();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, newName, handleSubmit]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-(--radius-card) border border-border bg-surface p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Rename File</h2>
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
          <div>
            <label htmlFor="filename" className="block text-sm font-medium text-foreground mb-2">
              File Name
            </label>
            <input
              id="filename"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              autoFocus
              className="w-full rounded-md border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-background"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-border bg-surface-elevated px-4 py-2 text-sm font-medium text-foreground transition hover:bg-surface"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!newName || newName === currentName}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-foreground transition hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Rename
          </button>
        </div>
      </div>
    </div>
  );
}
