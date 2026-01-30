type EmptyStateProps = {
  hasElectronAPI: boolean;
};

export function EmptyState({ hasElectronAPI }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface/50 py-24 text-center">
      <p className="text-foreground-muted">No media loaded.</p>
      <p className="mt-1 text-sm text-muted">
        {hasElectronAPI
          ? 'Select a folder or open file(s) to get started. Click an item to enter playlist mode.'
          : 'Run the app in Electron (npm run dev) to select a folder or files.'}
      </p>
    </div>
  );
}
