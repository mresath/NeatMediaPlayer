import { useState, useCallback, useEffect } from 'react';
import type { MediaItem } from './electron';
import type { LoopMode } from './types';
import {
  pathToMediaItem,
  shuffleIndices,
  reorderMedia,
  indexAfterDelete,
  indexAfterReorder,
} from './lib/utils';
import {
  AppHeader,
  EmptyState,
  MediaGrid,
  PlaylistView,
  ConvertFileModal,
  CombineFilesModal,
  PreferencesModal,
  RenameModal,
} from './components';

export default function App() {
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playlistMode, setPlaylistMode] = useState(false);
  const [playbackOrder, setPlaybackOrder] = useState<number[]>([]);
  const [playbackIndex, setPlaybackIndex] = useState(0);
  const [shuffleOn, setShuffleOn] = useState(false);
  const [loopMode, setLoopMode] = useState<LoopMode>('none');
  const [volume, setVolume] = useState(() => {
    const saved = localStorage.getItem('nmp-volume');
    return saved ? parseFloat(saved) : 1;
  });
  const [isMuted, setIsMuted] = useState(() => {
    const saved = localStorage.getItem('nmp-muted');
    return saved === 'true';
  });
  const [playbackSpeed, setPlaybackSpeed] = useState(() => {
    const saved = localStorage.getItem('nmp-playback-speed');
    return saved ? parseFloat(saved) : 1;
  });
  const [startInFullscreen, setStartInFullscreen] = useState(() => {
    const saved = localStorage.getItem('nmp-start-fullscreen');
    return saved === 'true';
  });
  const [quitKey, setQuitKey] = useState(() => {
    const saved = localStorage.getItem('nmp-quit-key');
    return saved || 'q';
  });
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [showCombineModal, setShowCombineModal] = useState(false);
  const [showPreferencesModal, setShowPreferencesModal] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [convertFileInitial, setConvertFileInitial] = useState<MediaItem | null>(null);
  const [combineFileInitial, setCombineFileInitial] = useState<MediaItem | null>(null);
  const [renameItemIndex, setRenameItemIndex] = useState<number | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.loadFavorites().then(setFavorites).catch(() => setFavorites([]));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('nmp-volume', String(volume));
  }, [volume]);

  useEffect(() => {
    localStorage.setItem('nmp-muted', String(isMuted));
  }, [isMuted]);

  useEffect(() => {
    localStorage.setItem('nmp-playback-speed', String(playbackSpeed));
  }, [playbackSpeed]);

  useEffect(() => {
    localStorage.setItem('nmp-start-fullscreen', String(startInFullscreen));
  }, [startInFullscreen]);

  useEffect(() => {
    localStorage.setItem('nmp-quit-key', quitKey);
  }, [quitKey]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === quitKey.toLowerCase() && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (!(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
          e.preventDefault();
          if (window.electronAPI) {
            window.electronAPI.quitApp();
          }
        }
      }
    };
    document.addEventListener('keydown', handleGlobalKeyDown);
    return () => document.removeEventListener('keydown', handleGlobalKeyDown);
  }, [quitKey]);

  const handleSelectFolder = useCallback(async () => {
    if (!window.electronAPI) {
      setError('Desktop API not available. Run the app with: npm run dev');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const folderPath = await window.electronAPI.openFolderDialog();
      if (folderPath) {
        const items = window.electronAPI.scanFolder(folderPath);
        setMedia(items);
        await window.electronAPI.addRecentItem(folderPath, 'folder');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load folder');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleOpenFile = useCallback(async () => {
    if (!window.electronAPI) {
      setError('Desktop API not available. Run the app with: npm run dev');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const paths = await window.electronAPI.openFileDialog();
      if (paths?.length) {
        const items = paths.map(pathToMediaItem);
        setMedia((prev) => {
          const existingPaths = new Set(prev.map(m => m.path));
          const newItems = items.filter(item => !existingPaths.has(item.path));
          return [...prev, ...newItems];
        });
        for (const filePath of paths) {
          await window.electronAPI.addRecentItem(filePath, 'file');
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to open file(s)');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleOpenFavorites = useCallback(async () => {
    if (!window.electronAPI) {
      setError('Desktop API not available. Run the app with: npm run dev');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const favoritePaths = await window.electronAPI.loadFavorites();
      if (favoritePaths && favoritePaths.length > 0) {
        const items = favoritePaths.map(pathToMediaItem);
        setMedia((prev) => {
          const existingPaths = new Set(prev.map(m => m.path));
          const newItems = items.filter(item => !existingPaths.has(item.path));
          return [...prev, ...newItems];
        });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load favorites');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (window.electronAPI) {
      const handleMenuCommand = (
        command: 'openFolder' | 'openFiles' | 'convertFile' | 'combineFiles' | 'openFavorites' | 'preferences' | 'openRecent',
        arg1?: string,
        arg2?: string
      ) => {
        if (command === 'openFolder') {
          handleSelectFolder();
        } else if (command === 'openFiles') {
          handleOpenFile();
        } else if (command === 'convertFile') {
          handleOpenConvertModal();
        } else if (command === 'combineFiles') {
          handleOpenCombineModal();
        } else if (command === 'openFavorites') {
          handleOpenFavorites();
        } else if (command === 'preferences') {
          setShowPreferencesModal(true);
        } else if (command === 'openRecent' && arg1 && arg2) {
          const itemPath = arg1;
          const type = arg2;
          if (type === 'folder') {
            try {
              const items = window.electronAPI.scanFolder(itemPath);
              setMedia(items);
            } catch (e) {
              setError(e instanceof Error ? e.message : 'Failed to load folder');
            }
          } else if (type === 'file') {
            try {
              const item = pathToMediaItem(itemPath);
              setMedia((prev) => {
                const existingPaths = new Set(prev.map(m => m.path));
                if (!existingPaths.has(item.path)) {
                  return [...prev, item];
                }
                return prev;
              });
            } catch (e) {
              setError(e instanceof Error ? e.message : 'Failed to open file');
            }
          }
        }
      };
      
      const cleanup = window.electronAPI.onMenuCommand(handleMenuCommand);
      
      return cleanup;
    }
    // Only run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enterPlaylistMode = useCallback(
    (index: number) => {
      const n = media.length;
      if (n === 0) return;
      const order = shuffleOn ? shuffleIndices(n) : Array.from({ length: n }, (_, i) => i);
      const newPlaybackIndex = order.indexOf(index);
      setPlaybackOrder(order);
      setPlaybackIndex(newPlaybackIndex >= 0 ? newPlaybackIndex : 0);
      setPlaylistMode(true);
    },
    [media.length, shuffleOn]
  );

  const exitPlaylistMode = useCallback(() => setPlaylistMode(false), []);

  const handleShuffleToggle = useCallback(() => {
    const nextShuffle = !shuffleOn;
    setShuffleOn(nextShuffle);
    const n = media.length;
    if (n === 0) return;
    const currentMediaIndex = playbackOrder[playbackIndex];
    const order = nextShuffle ? shuffleIndices(n) : Array.from({ length: n }, (_, i) => i);
    const newPlaybackIndex = order.indexOf(currentMediaIndex);
    setPlaybackOrder(order);
    setPlaybackIndex(newPlaybackIndex >= 0 ? newPlaybackIndex : 0);
  }, [shuffleOn, media.length, playbackOrder, playbackIndex]);

  const handleLoopCycle = useCallback(() => {
    setLoopMode((prev) => (prev === 'none' ? 'list' : prev === 'list' ? 'one' : 'none'));
  }, []);

  const handlePrev = useCallback(() => {
    const n = playbackOrder.length;
    if (n === 0) return;
    if (loopMode === 'list' && playbackIndex === 0) setPlaybackIndex(n - 1);
    else if (playbackIndex > 0) setPlaybackIndex((i) => i - 1);
  }, [playbackOrder.length, playbackIndex, loopMode]);

  const handleNext = useCallback(() => {
    const n = playbackOrder.length;
    if (n === 0) return;
    if (loopMode === 'list' && playbackIndex === n - 1) setPlaybackIndex(0);
    else if (playbackIndex < n - 1) setPlaybackIndex((i) => i + 1);
  }, [playbackOrder.length, playbackIndex, loopMode]);

  const handleSelectInPlaylist = useCallback((orderIndex: number) => {
    setPlaybackIndex(orderIndex);
  }, []);

  const handleDeleteItem = useCallback(
    (mediaIndex: number) => {
      const newMedia = media.filter((_, i) => i !== mediaIndex);
      const newPlaybackOrder = playbackOrder
        .map((idx) => indexAfterDelete(idx, mediaIndex))
        .filter((idx) => idx >= 0);
      const currentMediaIndex = playbackOrder[playbackIndex];
      let newPlaybackIndex = 0;
      if (currentMediaIndex !== mediaIndex && newPlaybackOrder.length > 0) {
        const newCurrentIdx = indexAfterDelete(currentMediaIndex, mediaIndex);
        const pos = newPlaybackOrder.indexOf(newCurrentIdx);
        newPlaybackIndex = pos >= 0 ? Math.min(pos, newPlaybackOrder.length - 1) : 0;
      }
      setMedia(newMedia);
      setPlaybackOrder(newPlaybackOrder);
      setPlaybackIndex(newPlaybackIndex);
      if (newMedia.length <= 1) setPlaylistMode(false);
    },
    [media, playbackOrder, playbackIndex]
  );

  const handleReorder = useCallback((from: number, to: number) => {
    if (from === to) return;
    setMedia((prev) => reorderMedia(prev, from, to));
    setPlaybackOrder((prev) => prev.map((idx) => indexAfterReorder(idx, from, to)));
  }, []);

  const handleOpenConvertModal = useCallback((file: MediaItem | null = null) => {
    setConvertFileInitial(file);
    setShowConvertModal(true);
  }, []);

  const handleCloseConvertModal = useCallback(() => {
    setShowConvertModal(false);
    setConvertFileInitial(null);
  }, []);

  const handleConvertComplete = useCallback((outputPath: string) => {
    const newItem = pathToMediaItem(outputPath);
    setMedia((prev) => [...prev, newItem]);
  }, []);

  const handleOpenCombineModal = useCallback((file: MediaItem | null = null) => {
    setCombineFileInitial(file);
    setShowCombineModal(true);
  }, []);

  const handleCloseCombineModal = useCallback(() => {
    setShowCombineModal(false);
    setCombineFileInitial(null);
  }, []);

  const handleCombineComplete = useCallback((outputPath: string) => {
    const newItem = pathToMediaItem(outputPath);
    setMedia((prev) => [...prev, newItem]);
  }, []);

  const handleDuplicateItem = useCallback(async (mediaIndex: number) => {
    if (!window.electronAPI) return;
    try {
      const item = media[mediaIndex];
      const result = await window.electronAPI.duplicateFile(item.path);
      if (result.success && result.newPath) {
        const newItem = pathToMediaItem(result.newPath);
        setMedia((prev) => [...prev, newItem]);
      } else if (result.error) {
        setError(`Failed to duplicate file: ${result.error}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to duplicate file');
    }
  }, [media]);

  const handleDeleteFileItem = useCallback(async (mediaIndex: number) => {
    if (!window.electronAPI) return;
    try {
      const item = media[mediaIndex];
      const result = await window.electronAPI.deleteFile(item.path);
      if (result.success) {
        handleDeleteItem(mediaIndex);
      } else if (result.error) {
        setError(`Failed to delete file: ${result.error}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete file');
    }
  }, [media, handleDeleteItem]);

  const handleRenameItem = useCallback((mediaIndex: number) => {
    setRenameItemIndex(mediaIndex);
    setShowRenameModal(true);
  }, []);

  const handleRenameSubmit = useCallback(async (newName: string) => {
    if (!window.electronAPI || renameItemIndex === null) return;
    try {
      const item = media[renameItemIndex];
      const result = await window.electronAPI.renameFile(item.path, newName);
      if (result.success && result.newPath) {
        const newItem = pathToMediaItem(result.newPath);
        setMedia((prev) => prev.map((m, i) => i === renameItemIndex ? newItem : m));
      } else if (result.error) {
        setError(`Failed to rename file: ${result.error}`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to rename file');
    }
  }, [media, renameItemIndex]);

  const handleToggleFavorite = useCallback(async (mediaIndex: number) => {
    if (!window.electronAPI) return;
    try {
      const item = media[mediaIndex];
      const result = await window.electronAPI.toggleFavorite(item.path);
      if (result.success) {
        setFavorites(prev => 
          result.isFavorite 
            ? [...prev, item.path]
            : prev.filter(f => f !== item.path)
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to toggle favorite');
    }
  }, [media]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppHeader
        loading={loading}
        onSelectFolder={handleSelectFolder}
        onOpenFile={handleOpenFile}
      />

      <main className="mx-auto max-w-7xl px-6 py-6">
        {error && (
          <div className="mb-4 rounded-(--radius-card) border border-danger-border bg-danger-bg px-4 py-3 text-danger">
            {error}
          </div>
        )}

        {media.length === 0 && !loading && (
          <EmptyState hasElectronAPI={typeof window !== 'undefined' && !!window.electronAPI} />
        )}

        {media.length > 0 && !playlistMode && (
          <MediaGrid
            media={media}
            favorites={favorites}
            showFavoritesOnly={showFavoritesOnly}
            onToggleShowFavorites={() => setShowFavoritesOnly(prev => !prev)}
            onSelectItem={enterPlaylistMode}
            onDeleteItem={handleDeleteItem}
            onConvertItem={(index) => handleOpenConvertModal(media[index])}
            onCombineItem={(index) => handleOpenCombineModal(media[index])}
            onDuplicateItem={handleDuplicateItem}
            onRenameItem={handleRenameItem}
            onDeleteFileItem={handleDeleteFileItem}
            onToggleFavorite={handleToggleFavorite}
            onReorder={handleReorder}
          />
        )}

        {playlistMode && media.length > 0 && (
          <PlaylistView
            media={media}
            favorites={favorites}
            showFavoritesOnly={showFavoritesOnly}
            onToggleShowFavorites={() => setShowFavoritesOnly(prev => !prev)}
            playbackOrder={playbackOrder}
            playbackIndex={playbackIndex}
            shuffleOn={shuffleOn}
            loopMode={loopMode}
            volume={volume}
            isMuted={isMuted}
            playbackSpeed={playbackSpeed}
            onVolumeChange={setVolume}
            onMutedChange={setIsMuted}
            onPlaybackSpeedChange={setPlaybackSpeed}
            onShuffleToggle={handleShuffleToggle}
            onLoopCycle={handleLoopCycle}
            onPrev={handlePrev}
            onNext={handleNext}
            onBack={exitPlaylistMode}
            onSelectIndex={handleSelectInPlaylist}
            onDuplicateItem={handleDuplicateItem}
            onRenameItem={handleRenameItem}
            onDeleteFileItem={handleDeleteFileItem}
            onToggleFavorite={handleToggleFavorite}
            onDeleteItem={handleDeleteItem}
            onConvertItem={(index) => handleOpenConvertModal(media[index])}
            onCombineItem={(index) => handleOpenCombineModal(media[index])}
            onReorder={handleReorder}
          />
        )}
      </main>

      {showConvertModal && (
        <ConvertFileModal
          initialFile={convertFileInitial}
          onClose={handleCloseConvertModal}
          onConvert={handleConvertComplete}
        />
      )}

      {showCombineModal && (
        <CombineFilesModal
          initialFile={combineFileInitial}
          onClose={handleCloseCombineModal}
          onCombine={handleCombineComplete}
        />
      )}

      {showPreferencesModal && (
        <PreferencesModal
          startInFullscreen={startInFullscreen}
          quitKey={quitKey}
          onClose={() => setShowPreferencesModal(false)}
          onToggleFullscreen={setStartInFullscreen}
          onQuitKeyChange={setQuitKey}
        />
      )}

      {showRenameModal && renameItemIndex !== null && (
        <RenameModal
          currentName={media[renameItemIndex].name}
          onClose={() => {
            setShowRenameModal(false);
            setRenameItemIndex(null);
          }}
          onRename={handleRenameSubmit}
        />
      )}
    </div>
  );
}
