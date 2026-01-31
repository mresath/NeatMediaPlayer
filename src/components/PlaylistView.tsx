import { useRef, useEffect, useCallback, useState, useMemo } from "react";
import {
  Shuffle,
  Repeat,
  Repeat1,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Trash2,
  GripVertical,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  MoreVertical,
  FolderOpen,
  Music,
  RefreshCw,
  Merge,
  Copy,
  Trash,
  Edit,
  Gauge,
  Heart,
  Filter,
  FilterX,
} from "lucide-react";
import { toFileUrl } from "../lib/utils";
import type { MediaItem } from "../electron";
import type { LoopMode } from "../types";

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const PLAYLIST_DRAG_KEY = "application/x-nmp-playlist-media-index";

type PlaylistViewProps = {
  media: MediaItem[];
  favorites: string[];
  showFavoritesOnly: boolean;
  onToggleShowFavorites: () => void;
  playbackOrder: number[];
  playbackIndex: number;
  shuffleOn: boolean;
  loopMode: LoopMode;
  volume: number;
  isMuted: boolean;
  playbackSpeed: number;
  onVolumeChange: (volume: number) => void;
  onMutedChange: (muted: boolean) => void;
  onPlaybackSpeedChange: (speed: number) => void;
  onShuffleToggle: () => void;
  onLoopCycle: () => void;
  onPrev: () => void;
  onNext: () => void;
  onBack: () => void;
  onSelectIndex: (orderIndex: number) => void;
  onDeleteItem: (mediaIndex: number) => void;
  onConvertItem: (mediaIndex: number) => void;
  onCombineItem: (mediaIndex: number) => void;
  onDuplicateItem: (mediaIndex: number) => void;
  onRenameItem: (mediaIndex: number) => void;
  onDeleteFileItem: (mediaIndex: number) => void;
  onToggleFavorite: (mediaIndex: number) => void;
  onReorder: (from: number, to: number) => void;
};

export function PlaylistView({
  media,
  favorites,
  showFavoritesOnly,
  onToggleShowFavorites,
  playbackOrder,
  playbackIndex,
  shuffleOn,
  loopMode,
  volume: volumeProp,
  isMuted: isMutedProp,
  playbackSpeed: playbackSpeedProp,
  onVolumeChange,
  onMutedChange,
  onPlaybackSpeedChange,
  onShuffleToggle,
  onLoopCycle,
  onPrev,
  onNext,
  onBack,
  onSelectIndex,
  onDeleteItem,
  onConvertItem,
  onCombineItem,
  onDuplicateItem,
  onRenameItem,
  onDeleteFileItem,
  onToggleFavorite,
  onReorder,
}: PlaylistViewProps) {
  // Filter playback order to only include favorites when showFavoritesOnly is true
  const effectivePlaybackOrder = showFavoritesOnly
    ? playbackOrder.filter((mediaIndex) =>
        favorites.includes(media[mediaIndex].path),
      )
    : playbackOrder;

  const effectivePlaybackIndex = showFavoritesOnly
    ? effectivePlaybackOrder.indexOf(playbackOrder[playbackIndex])
    : playbackIndex;

  const currentMediaIndex =
    effectivePlaybackOrder[
      effectivePlaybackIndex >= 0 ? effectivePlaybackIndex : 0
    ];
  const [dragOverMediaIndex, setDragOverMediaIndex] = useState<number | null>(
    null,
  );
  const [openMenuIndex, setOpenMenuIndex] = useState<number | null>(null);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);

  const handleSelectByMediaIndex = useCallback(
    (mediaIndex: number) => {
      const orderIndex = playbackOrder.indexOf(mediaIndex);
      if (orderIndex >= 0) onSelectIndex(orderIndex);
    },
    [playbackOrder, onSelectIndex],
  );

  const handleDragStart = useCallback(
    (e: React.DragEvent, mediaIndex: number) => {
      e.dataTransfer.setData(PLAYLIST_DRAG_KEY, String(mediaIndex));
      e.dataTransfer.effectAllowed = "move";
    },
    [],
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent, mediaIndex: number) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      setDragOverMediaIndex(mediaIndex);
    },
    [],
  );

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node))
      setDragOverMediaIndex(null);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent, dropMediaIndex: number) => {
      e.preventDefault();
      setDragOverMediaIndex(null);
      const from = e.dataTransfer.getData(PLAYLIST_DRAG_KEY);
      if (from === "") return;
      const fromIndex = parseInt(from, 10);
      if (Number.isNaN(fromIndex) || fromIndex === dropMediaIndex) return;
      onReorder(fromIndex, dropMediaIndex);
    },
    [onReorder],
  );

  const handleShowInFolder = useCallback(
    (mediaIndex: number) => {
      if (window.electronAPI) {
        window.electronAPI.showInFolder(media[mediaIndex].path);
      }
      setOpenMenuIndex(null);
    },
    [media],
  );

  const current = media[currentMediaIndex];
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const videoContainerRef = useRef<HTMLDivElement>(null);
  const speedMenuRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showControls, setShowControls] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const loopOne =
    loopMode === "one" &&
    (current?.type === "video" || current?.type === "audio");

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        speedMenuRef.current &&
        !speedMenuRef.current.contains(e.target as Node)
      ) {
        setShowSpeedMenu(false);
      }
    };
    if (showSpeedMenu) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showSpeedMenu]);

  useEffect(() => {
    if (current?.type === "video" && videoRef.current) {
      setCurrentTime(0);
      setDuration(0);
      videoRef.current.volume = volumeProp;
      videoRef.current.muted = isMutedProp;
      videoRef.current.playbackRate = playbackSpeedProp;
      videoRef.current.play().catch(() => {});
    } else if (current?.type === "audio" && audioRef.current) {
      setCurrentTime(0);
      setDuration(0);
      audioRef.current.volume = volumeProp;
      audioRef.current.muted = isMutedProp;
      audioRef.current.playbackRate = playbackSpeedProp;
      audioRef.current.play().catch(() => {});
    }
  }, [currentMediaIndex, current?.type]);

  useEffect(() => {
    const videoEl = videoRef.current;
    const audioEl = audioRef.current;
    const el =
      current?.type === "video"
        ? videoEl
        : current?.type === "audio"
          ? audioEl
          : null;
    if (!el) return;
    const onTimeUpdate = () => setCurrentTime(el.currentTime);
    const onLoadedMetadata = () => setDuration(el.duration);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    el.addEventListener("timeupdate", onTimeUpdate);
    el.addEventListener("loadedmetadata", onLoadedMetadata);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    return () => {
      el.removeEventListener("timeupdate", onTimeUpdate);
      el.removeEventListener("loadedmetadata", onLoadedMetadata);
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
    };
  }, [currentMediaIndex, current?.type]);

  useEffect(() => {
    const onFullscreenChange = () =>
      setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  const handlePlayPause = useCallback(() => {
    const el =
      current?.type === "video"
        ? videoRef.current
        : current?.type === "audio"
          ? audioRef.current
          : null;
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  }, [current?.type]);

  const handleMuteToggle = useCallback(() => {
    const el =
      current?.type === "video"
        ? videoRef.current
        : current?.type === "audio"
          ? audioRef.current
          : null;
    if (!el) return;
    const newMuted = !el.muted;
    el.muted = newMuted;
    onMutedChange(newMuted);
  }, [current?.type, onMutedChange]);

  const handleVolumeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const v = parseFloat(e.target.value);
      const el =
        current?.type === "video"
          ? videoRef.current
          : current?.type === "audio"
            ? audioRef.current
            : null;
      if (el) {
        el.volume = v;
        el.muted = v === 0;
        onMutedChange(v === 0);
      }
      onVolumeChange(v);
    },
    [current?.type, onVolumeChange, onMutedChange],
  );

  const handleSeek = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const t = parseFloat(e.target.value);
      const el =
        current?.type === "video"
          ? videoRef.current
          : current?.type === "audio"
            ? audioRef.current
            : null;
      if (el) el.currentTime = t;
      setCurrentTime(t);
    },
    [current?.type],
  );

  const handleSpeedChange = useCallback(
    (speed: number) => {
      const el =
        current?.type === "video"
          ? videoRef.current
          : current?.type === "audio"
            ? audioRef.current
            : null;
      if (el) el.playbackRate = speed;
      onPlaybackSpeedChange(speed);
      setShowSpeedMenu(false);
    },
    [current?.type, onPlaybackSpeedChange],
  );

  const handleFullscreen = useCallback(() => {
    const container = videoContainerRef.current;
    if (!container) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      container.requestFullscreen();
    }
  }, []);

  // When filtering favorites, use the effective playback order
  const canPrev = useMemo(
    () =>
      showFavoritesOnly
        ? effectivePlaybackIndex > 0 || loopMode === "list"
        : playbackIndex > 0 || loopMode === "list",
    [showFavoritesOnly, effectivePlaybackIndex, playbackIndex, loopMode],
  );
  const canNext = useMemo(
    () =>
      showFavoritesOnly
        ? effectivePlaybackIndex < effectivePlaybackOrder.length - 1 ||
          loopMode === "list"
        : playbackIndex < playbackOrder.length - 1 || loopMode === "list",
    [
      showFavoritesOnly,
      effectivePlaybackIndex,
      effectivePlaybackOrder.length,
      playbackIndex,
      playbackOrder.length,
      loopMode,
    ],
  );

  // Override navigation when filtering to use effective order
  const handlePrev = useCallback(() => {
    if (showFavoritesOnly && effectivePlaybackOrder.length > 0) {
      let newEffectiveIndex = effectivePlaybackIndex - 1;
      if (newEffectiveIndex < 0) {
        if (loopMode === "list") {
          newEffectiveIndex = effectivePlaybackOrder.length - 1;
        } else {
          return;
        }
      }
      const newMediaIndex = effectivePlaybackOrder[newEffectiveIndex];
      const newPlaybackIndex = playbackOrder.indexOf(newMediaIndex);
      if (newPlaybackIndex >= 0) onSelectIndex(newPlaybackIndex);
    } else {
      onPrev();
    }
  }, [
    showFavoritesOnly,
    effectivePlaybackIndex,
    effectivePlaybackOrder,
    loopMode,
    playbackOrder,
    onSelectIndex,
    onPrev,
  ]);

  const handleNext = useCallback(() => {
    if (showFavoritesOnly && effectivePlaybackOrder.length > 0) {
      let newEffectiveIndex = effectivePlaybackIndex + 1;
      if (newEffectiveIndex >= effectivePlaybackOrder.length) {
        if (loopMode === "list") {
          newEffectiveIndex = 0;
        } else {
          return;
        }
      }
      const newMediaIndex = effectivePlaybackOrder[newEffectiveIndex];
      const newPlaybackIndex = playbackOrder.indexOf(newMediaIndex);
      if (newPlaybackIndex >= 0) onSelectIndex(newPlaybackIndex);
    } else {
      onNext();
    }
  }, [
    showFavoritesOnly,
    effectivePlaybackIndex,
    effectivePlaybackOrder,
    loopMode,
    playbackOrder,
    onSelectIndex,
    onNext,
  ]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent keyboard shortcuts when typing in input fields
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      switch (e.key) {
        case "f":
        case "F":
          e.preventDefault();
          handleFullscreen();
          break;
        case "m":
        case "M":
          e.preventDefault();
          handleMuteToggle();
          break;
        case " ":
          e.preventDefault();
          handlePlayPause();
          break;
        case "ArrowLeft":
          e.preventDefault();
          if (e.shiftKey) {
            // Shift + Left Arrow: previous video or restart if at first
            if (canPrev) {
              handlePrev();
            } else {
              // At first video with no loop, restart it
              const el =
                current?.type === "video"
                  ? videoRef.current
                  : current?.type === "audio"
                    ? audioRef.current
                    : null;
              if (el) {
                el.currentTime = 0;
                setCurrentTime(0);
              }
            }
          } else {
            // Left Arrow: seek back 5 seconds
            const el =
              current?.type === "video"
                ? videoRef.current
                : current?.type === "audio"
                  ? audioRef.current
                  : null;
            if (el) {
              const newTime = Math.max(0, el.currentTime - 5);
              el.currentTime = newTime;
              setCurrentTime(newTime);
            }
          }
          break;
        case "ArrowRight":
          e.preventDefault();
          if (e.shiftKey) {
            // Shift + Right Arrow: next video or end if at last
            if (canNext) {
              handleNext();
            } else {
              // At last video with no loop, skip to end
              const el =
                current?.type === "video"
                  ? videoRef.current
                  : current?.type === "audio"
                    ? audioRef.current
                    : null;
              if (el && el.duration) {
                el.currentTime = el.duration;
                setCurrentTime(el.duration);
              }
            }
          } else {
            // Right Arrow: seek forward 5 seconds
            const el =
              current?.type === "video"
                ? videoRef.current
                : current?.type === "audio"
                  ? audioRef.current
                  : null;
            if (el && el.duration) {
              const newTime = Math.min(el.duration, el.currentTime + 5);
              el.currentTime = newTime;
              setCurrentTime(newTime);
            }
          }
          break;
        case "ArrowUp":
          e.preventDefault();
          {
            const el =
              current?.type === "video"
                ? videoRef.current
                : current?.type === "audio"
                  ? audioRef.current
                  : null;
            if (el) {
              const newVolume = Math.min(1, el.volume + 0.05);
              el.volume = newVolume;
              el.muted = newVolume === 0;
              onVolumeChange(newVolume);
              onMutedChange(newVolume === 0);
            }
          }
          break;
        case "ArrowDown":
          e.preventDefault();
          {
            const el =
              current?.type === "video"
                ? videoRef.current
                : current?.type === "audio"
                  ? audioRef.current
                  : null;
            if (el) {
              const newVolume = Math.max(0, el.volume - 0.05);
              el.volume = newVolume;
              el.muted = newVolume === 0;
              onVolumeChange(newVolume);
              onMutedChange(newVolume === 0);
            }
          }
          break;
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [
    handleFullscreen,
    handlePlayPause,
    handleMuteToggle,
    onNext,
    onPrev,
    current?.type,
    onVolumeChange,
    onMutedChange,
    playbackIndex,
    playbackOrder.length,
    loopMode,
    canPrev,
    handlePrev,
    canNext,
    handleNext,
  ]);

  const src = useMemo(() => toFileUrl(current.path), [current.path]);

  if (!current) return null;

  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-background">
      <header className="flex shrink-0 items-center justify-between border-b border-border bg-surface/95 px-4 py-2 backdrop-blur">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 rounded-(--radius-button) px-3 py-2 text-foreground-muted transition hover:bg-surface-elevated hover:text-foreground"
          aria-label="Back to grid"
        >
          <LayoutGrid className="h-5 w-5" />
          <span>Grid</span>
        </button>
        <h2 className="truncate text-sm font-medium text-foreground-muted">
          {current.name}
        </h2>
        <div className="w-24" />
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-4 p-4 md:flex-row">
        <div
          ref={current.type === "video" ? videoContainerRef : undefined}
          className="relative flex flex-1 flex-col items-center justify-center overflow-hidden rounded-xl bg-surface"
          onMouseEnter={() =>
            (current.type === "video" || current.type === "audio") &&
            setShowControls(true)
          }
          onMouseLeave={() =>
            (current.type === "video" || current.type === "audio") &&
            setShowControls(false)
          }
        >
          {current.type === "video" ? (
            <>
              <video
                ref={videoRef}
                src={src}
                className={
                  isFullscreen
                    ? "h-full w-full object-contain"
                    : "max-h-full max-w-full object-contain"
                }
                muted={isMutedProp}
                loop={loopOne}
                playsInline
                autoPlay
                onClick={handlePlayPause}
                onEnded={() => {
                  if (!loopOne && canNext) handleNext();
                }}
              />
              <div
                className={`absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-linear-to-t from-black/80 to-transparent p-3 transition-opacity ${
                  showControls || isFullscreen ? "opacity-100" : "opacity-0"
                }`}
              >
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  step={0.1}
                  value={currentTime}
                  onChange={handleSeek}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/30 accent-primary [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePlayPause}
                    className="rounded p-1.5 text-white transition hover:bg-white/20"
                    aria-label={isPlaying ? "Pause" : "Play"}
                  >
                    {isPlaying ? (
                      <Pause className="h-5 w-5" />
                    ) : (
                      <Play className="h-5 w-5" />
                    )}
                  </button>
                  <span className="min-w-18 text-xs text-white/90">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                  <div className="flex flex-1 items-center gap-1">
                    <button
                      type="button"
                      onClick={handleMuteToggle}
                      className="rounded p-1.5 text-white transition hover:bg-white/20"
                      aria-label={isMutedProp ? "Unmute" : "Mute"}
                    >
                      {isMutedProp ? (
                        <VolumeX className="h-5 w-5" />
                      ) : (
                        <Volume2 className="h-5 w-5" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={isMutedProp ? 0 : volumeProp}
                      onChange={handleVolumeChange}
                      className="h-1 w-24 max-w-20 cursor-pointer appearance-none rounded-full bg-white/30 accent-primary [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
                    />
                  </div>
                  <div className="relative" ref={speedMenuRef}>
                    <button
                      type="button"
                      onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                      className="flex items-center gap-1 rounded px-2 py-1 text-xs text-white transition hover:bg-white/20"
                      aria-label="Playback speed"
                    >
                      <Gauge className="h-4 w-4" />
                      <span>{playbackSpeedProp}x</span>
                    </button>
                    {showSpeedMenu && (
                      <div className="absolute bottom-full right-0 mb-2 w-32 rounded-md bg-surface-elevated border border-border shadow-lg overflow-hidden">
                        {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map(
                          (speed) => (
                            <button
                              key={speed}
                              type="button"
                              onClick={() => handleSpeedChange(speed)}
                              className={`flex w-full items-center justify-between px-3 py-2 text-sm transition hover:bg-surface ${
                                playbackSpeedProp === speed
                                  ? "bg-primary/20 text-primary"
                                  : "text-foreground"
                              }`}
                            >
                              <span>{speed}x</span>
                              {playbackSpeedProp === speed && <span>✓</span>}
                            </button>
                          ),
                        )}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={handleFullscreen}
                    className="rounded p-1.5 text-white transition hover:bg-white/20"
                    aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                  >
                    {isFullscreen ? (
                      <Minimize className="h-5 w-5" />
                    ) : (
                      <Maximize className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>
            </>
          ) : current.type === "audio" ? (
            <>
              <audio
                ref={audioRef}
                src={src}
                loop={loopOne}
                autoPlay
                onEnded={() => {
                  if (!loopOne && canNext) handleNext();
                }}
              />
              <div className="flex flex-col items-center justify-center gap-4">
                <Music className="h-32 w-32 text-muted" />
                <p className="text-lg font-medium text-foreground">
                  {current.name}
                </p>
              </div>
              <div
                className={`absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-linear-to-t from-black/80 to-transparent p-3 transition-opacity ${
                  showControls ? "opacity-100" : "opacity-0"
                }`}
              >
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  step={0.1}
                  value={currentTime}
                  onChange={handleSeek}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/30 accent-primary [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePlayPause}
                    className="rounded p-1.5 text-white transition hover:bg-white/20"
                    aria-label={isPlaying ? "Pause" : "Play"}
                  >
                    {isPlaying ? (
                      <Pause className="h-5 w-5" />
                    ) : (
                      <Play className="h-5 w-5" />
                    )}
                  </button>
                  <span className="min-w-18 text-xs text-white/90">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                  <div className="flex flex-1 items-center gap-1">
                    <button
                      type="button"
                      onClick={handleMuteToggle}
                      className="rounded p-1.5 text-white transition hover:bg-white/20"
                      aria-label={isMutedProp ? "Unmute" : "Mute"}
                    >
                      {isMutedProp ? (
                        <VolumeX className="h-5 w-5" />
                      ) : (
                        <Volume2 className="h-5 w-5" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={isMutedProp ? 0 : volumeProp}
                      onChange={handleVolumeChange}
                      className="h-1 w-24 max-w-20 cursor-pointer appearance-none rounded-full bg-white/30 accent-primary [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary"
                    />
                  </div>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                      className="flex items-center gap-1 rounded px-2 py-1 text-xs text-white transition hover:bg-white/20"
                      aria-label="Playback speed"
                    >
                      <Gauge className="h-4 w-4" />
                      <span>{playbackSpeedProp}x</span>
                    </button>
                    {showSpeedMenu && (
                      <div className="absolute bottom-full right-0 mb-2 w-32 rounded-md bg-surface-elevated border border-border shadow-lg overflow-hidden">
                        {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map(
                          (speed) => (
                            <button
                              key={speed}
                              type="button"
                              onClick={() => handleSpeedChange(speed)}
                              className={`flex w-full items-center justify-between px-3 py-2 text-sm transition hover:bg-surface ${
                                playbackSpeedProp === speed
                                  ? "bg-primary/20 text-primary"
                                  : "text-foreground"
                              }`}
                            >
                              <span>{speed}x</span>
                              {playbackSpeedProp === speed && <span>✓</span>}
                            </button>
                          ),
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <img
              src={src}
              alt={current.name}
              className="max-h-full max-w-full object-contain"
            />
          )}
        </div>

        <aside className="flex w-full flex-col gap-2 md:w-56 lg:w-72">
          <div className="flex items-center gap-1 rounded-(--radius-card) bg-surface p-1">
            <button
              type="button"
              onClick={handlePrev}
              disabled={!canPrev}
              className="rounded-md p-2 text-foreground-muted transition hover:bg-surface-elevated hover:text-foreground disabled:opacity-40 disabled:hover:bg-transparent"
              aria-label="Previous"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={!canNext}
              className="rounded-md p-2 text-foreground-muted transition hover:bg-surface-elevated hover:text-foreground disabled:opacity-40 disabled:hover:bg-transparent"
              aria-label="Next"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onShuffleToggle}
              className={`ml-1 rounded-md p-2 transition hover:bg-surface-elevated ${
                shuffleOn
                  ? "text-primary"
                  : "text-foreground-muted hover:text-foreground"
              }`}
              aria-label={shuffleOn ? "Shuffle on" : "Shuffle off"}
              title={shuffleOn ? "Shuffle on" : "Shuffle off"}
            >
              <Shuffle className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onLoopCycle}
              className={`rounded-md p-2 transition hover:bg-surface-elevated ${
                loopMode !== "none"
                  ? "text-primary"
                  : "text-foreground-muted hover:text-foreground"
              }`}
              aria-label={`Loop: ${loopMode}`}
              title={`Loop: ${loopMode} (click to cycle)`}
            >
              {loopMode === "one" ? (
                <Repeat1 className="h-5 w-5" />
              ) : (
                <Repeat className="h-5 w-5" />
              )}
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto rounded-(--radius-card) bg-surface p-2">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-medium text-muted">
                Playlist (drag to reorder)
              </p>
              <button
                type="button"
                onClick={onToggleShowFavorites}
                className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-xs transition ${
                  showFavoritesOnly
                    ? "bg-yellow-500/20 text-yellow-500 border border-yellow-500/30"
                    : "bg-surface-elevated text-foreground-muted hover:bg-surface-elevated/50 hover:text-foreground"
                }`}
              >
                {showFavoritesOnly ? (
                  <FilterX className="h-3.5 w-3.5" />
                ) : (
                  <Filter className="h-3.5 w-3.5" />
                )}
                <span>{showFavoritesOnly ? "All" : "Favorites"}</span>
              </button>
            </div>
            <div className="flex flex-col gap-1" onDragLeave={handleDragLeave}>
              {media.map((_, mediaIndex) => {
                const isHidden =
                  showFavoritesOnly &&
                  !favorites.includes(media[mediaIndex].path);
                if (isHidden) return null;
                const isFavorite = favorites.includes(media[mediaIndex].path);
                return (
                  <div
                    key={media[mediaIndex].path}
                    draggable
                    onDragStart={(e) => handleDragStart(e, mediaIndex)}
                    onDragOver={(e) => handleDragOver(e, mediaIndex)}
                    onDrop={(e) => handleDrop(e, mediaIndex)}
                    className={`flex cursor-grab active:cursor-grabbing items-center gap-1 rounded-md px-2 py-1.5 text-left text-sm transition group ${
                      mediaIndex === currentMediaIndex
                        ? "bg-primary-muted text-primary"
                        : "text-foreground-muted hover:bg-surface-elevated hover:text-foreground"
                    } ${dragOverMediaIndex === mediaIndex ? "ring-1 ring-primary ring-inset" : ""} ${isFavorite ? "ring-1 ring-yellow-500" : ""}`}
                  >
                    <span
                      className="shrink-0 text-muted opacity-0 group-hover:opacity-100"
                      aria-hidden
                    >
                      <GripVertical className="h-4 w-4" />
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSelectByMediaIndex(mediaIndex)}
                      className="flex min-w-0 flex-1 items-center gap-2"
                    >
                      <span className="min-w-5 shrink-0 text-muted">
                        {mediaIndex + 1}.
                      </span>
                      <span className="truncate">{media[mediaIndex].name}</span>
                    </button>
                    <div className="relative shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuIndex(
                            openMenuIndex === mediaIndex ? null : mediaIndex,
                          );
                        }}
                        className="rounded p-1 text-muted opacity-0 transition hover:bg-surface-elevated hover:text-foreground group-hover:opacity-100 focus:opacity-100 focus:outline-none"
                        aria-label="More options"
                      >
                        <MoreVertical className="h-3.5 w-3.5" />
                      </button>
                      {openMenuIndex === mediaIndex && (
                        <div className="absolute right-0 top-full mt-1 w-48 rounded-md bg-surface-elevated border border-border shadow-lg overflow-hidden z-20">
                          {mediaIndex === currentMediaIndex ? (
                            // Currently playing file
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleShowInFolder(mediaIndex);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-surface transition"
                              >
                                <FolderOpen className="h-3.5 w-3.5" />
                                <span>Show in Folder</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleFavorite(mediaIndex);
                                  setOpenMenuIndex(null);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-surface transition"
                              >
                                <Heart
                                  className={`h-3.5 w-3.5 ${isFavorite ? "fill-yellow-500 text-yellow-500" : ""}`}
                                />
                                <span>
                                  {isFavorite
                                    ? "Remove from Favorites"
                                    : "Add to Favorites"}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteItem(mediaIndex);
                                  setOpenMenuIndex(null);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-surface transition"
                              >
                                <Trash className="h-3.5 w-3.5" />
                                <span>Remove from List</span>
                              </button>
                            </>
                          ) : (
                            // Not currently playing - show all options
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleShowInFolder(mediaIndex);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-surface transition"
                              >
                                <FolderOpen className="h-3.5 w-3.5" />
                                <span>Show in Folder</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onConvertItem(mediaIndex);
                                  setOpenMenuIndex(null);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-surface transition"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                                <span>Convert File...</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onCombineItem(mediaIndex);
                                  setOpenMenuIndex(null);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-surface transition"
                              >
                                <Merge className="h-3.5 w-3.5" />
                                <span>Combine With...</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDuplicateItem(mediaIndex);
                                  setOpenMenuIndex(null);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-surface transition"
                              >
                                <Copy className="h-3.5 w-3.5" />
                                <span>Duplicate File</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onRenameItem(mediaIndex);
                                  setOpenMenuIndex(null);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-surface transition"
                              >
                                <Edit className="h-3.5 w-3.5" />
                                <span>Rename File</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleFavorite(mediaIndex);
                                  setOpenMenuIndex(null);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-surface transition"
                              >
                                <Heart
                                  className={`h-3.5 w-3.5 ${isFavorite ? "fill-yellow-500 text-yellow-500" : ""}`}
                                />
                                <span>
                                  {isFavorite
                                    ? "Remove from Favorites"
                                    : "Add to Favorites"}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteItem(mediaIndex);
                                  setOpenMenuIndex(null);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-surface transition"
                              >
                                <Trash className="h-3.5 w-3.5" />
                                <span>Remove from List</span>
                              </button>
                              <button
                                type="button"
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  if (
                                    window.confirm(
                                      `Are you sure you want to permanently delete "${media[mediaIndex].name}"? This cannot be undone.`,
                                    )
                                  ) {
                                    onDeleteFileItem(mediaIndex);
                                  }
                                  setOpenMenuIndex(null);
                                }}
                                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-destructive hover:bg-surface transition"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Delete File</span>
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
