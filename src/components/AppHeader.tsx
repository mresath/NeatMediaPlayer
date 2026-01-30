type AppHeaderProps = {
  loading: boolean;
  onSelectFolder: () => void;
  onOpenFile: () => void;
};

export function AppHeader({ loading, onSelectFolder, onOpenFile }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-surface/95 px-6 py-4 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Neat Media Player
        </h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSelectFolder}
            disabled={loading}
            className="rounded-[var(--radius-button)] bg-primary px-4 py-2 text-sm font-medium text-foreground transition hover:bg-primary-hover disabled:opacity-50"
          >
            {loading ? 'Loading…' : 'Select folder'}
          </button>
          <button
            type="button"
            onClick={onOpenFile}
            disabled={loading}
            className="rounded-[var(--radius-button)] border border-border bg-surface-elevated px-4 py-2 text-sm font-medium text-foreground-muted transition hover:bg-surface hover:text-foreground disabled:opacity-50"
          >
            Open file(s)
          </button>
        </div>
      </div>
    </header>
  );
}
