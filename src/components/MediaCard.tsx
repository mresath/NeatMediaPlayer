import { useCallback, useRef, useState, useEffect } from "react";
import {
  Trash2,
  MoreVertical,
  FolderOpen,
  Music,
  RefreshCw,
  Merge,
  Copy,
  Trash,
  Edit,
  Heart,
} from "lucide-react";
import { toFileUrl } from "../lib/utils";
import type { MediaItem } from "../electron";

type MediaCardProps = {
  item: MediaItem;
  index: number;
  isFavorite?: boolean;
  onClick?: () => void;
  onDelete?: () => void;
  onConvert?: () => void;
  onCombine?: () => void;
  onDuplicate?: () => void;
  onRename?: () => void;
  onDeleteFile?: () => void;
  onToggleFavorite?: () => void;
  onReorder?: (from: number, to: number) => void;
  isActive?: boolean;
};

const DRAG_DATA_KEY = "application/x-nmp-media-index";

export function MediaCard({
  item,
  index,
  isFavorite,
  onClick,
  onDelete,
  onConvert,
  onCombine,
  onDuplicate,
  onRename,
  onDeleteFile,
  onToggleFavorite,
  onReorder,
  isActive,
}: MediaCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const src = toFileUrl(item.path);

  const handleMouseEnter = useCallback(() => {
    if (item.type === "video" && videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  }, [item.type]);

  const handleMouseLeave = useCallback(() => {
    if (item.type === "video" && videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  }, [item.type]);

  const handleDragStart = useCallback(
    (e: React.DragEvent) => {
      e.dataTransfer.setData(DRAG_DATA_KEY, String(index));
      e.dataTransfer.effectAllowed = "move";
      e.currentTarget.setAttribute("data-dragging", "true");
    },
    [index],
  );

  const handleDragEnd = useCallback((e: React.DragEvent) => {
    e.currentTarget.removeAttribute("data-dragging");
    setIsDragOver(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node))
      setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const from = e.dataTransfer.getData(DRAG_DATA_KEY);
      if (from === "" || onReorder == null) return;
      const fromIndex = parseInt(from, 10);
      if (Number.isNaN(fromIndex) || fromIndex === index) return;
      onReorder(fromIndex, index);
    },
    [index, onReorder],
  );

  const wrapperClass = isActive
    ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
    : "";
  const dragClass = isDragOver
    ? "ring-2 ring-primary ring-inset opacity-80"
    : "";
  const draggingClass = "[&[data-dragging=true]]:opacity-50";

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        menuButtonRef.current &&
        !menuButtonRef.current.contains(e.target as Node)
      ) {
        setShowMenu(false);
      }
    };
    if (showMenu) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showMenu]);

  const handleShowInFolder = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (window.electronAPI) {
        window.electronAPI.showInFolder(item.path);
      }
      setShowMenu(false);
    },
    [item.path],
  );

  const handleDelete = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onDelete?.();
      setShowMenu(false);
    },
    [onDelete],
  );

  const handleDuplicate = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      setShowMenu(false);
      if (onDuplicate) {
        onDuplicate();
      }
    },
    [onDuplicate],
  );

  const handleDeleteFile = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      setShowMenu(false);
      if (onDeleteFile && window.confirm(`Are you sure you want to permanently delete "${item.name}"? This cannot be undone.`)) {
        onDeleteFile();
      }
    },
    [onDeleteFile, item.name],
  );
  const handleRename = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      setShowMenu(false);
      if (onRename) {
        await onRename();
      }
    },
    [onRename],
  );

  const handleToggleFavorite = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setShowMenu(false);
      if (onToggleFavorite) {
        onToggleFavorite();
      }
    },
    [onToggleFavorite],
  );

  const content = (
    <>
      {onDelete && (
        <div className="absolute right-2 top-2 z-10">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className="rounded-md bg-black/60 p-1.5 text-foreground opacity-0 transition hover:bg-black/80 hover:opacity-100 focus:opacity-100 focus:outline-none group-hover:opacity-100"
            aria-label="More options"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
          {showMenu && (
            <div
              ref={menuRef}
              className="absolute right-0 top-full mt-1 w-48 rounded-md bg-surface-elevated border border-border shadow-lg overflow-hidden z-50"
            >
              <button
                type="button"
                onClick={handleShowInFolder}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-surface transition"
              >
                <FolderOpen className="h-4 w-4" />
                <span>Show in Folder</span>
              </button>
              {onConvert && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onConvert();
                    setShowMenu(false);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-surface transition"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Convert File...</span>
                </button>
              )}
              {onCombine && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCombine();
                    setShowMenu(false);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-surface transition"
                >
                  <Merge className="h-4 w-4" />
                  <span>Combine With...</span>
                </button>
              )}
              {onDuplicate && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDuplicate(e);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-surface transition"
                >
                  <Copy className="h-4 w-4" />
                  <span>Duplicate File</span>
                </button>
              )}
              {onRename && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRename(e);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-surface transition"
                >
                  <Edit className="h-4 w-4" />
                  <span>Rename File</span>
                </button>
              )}
              {onToggleFavorite && (
                <button
                  type="button"
                  onClick={handleToggleFavorite}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-surface transition"
                >
                  <Heart className={`h-4 w-4 ${isFavorite ? 'fill-yellow-500 text-yellow-500' : ''}`} />
                  <span>{isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleDelete}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-foreground hover:bg-surface transition"
              >
                <Trash className="h-4 w-4" />
                <span>Remove from List</span>
              </button>
              {onDeleteFile && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteFile(e);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-destructive hover:bg-surface transition"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete File</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
      {item.type === "video" ? (
        <div className="absolute inset-0 overflow-hidden rounded-(--radius-card)">
          <video
            ref={videoRef}
            src={src}
            className="h-full w-full object-contain pointer-events-none"
            muted
            loop
            playsInline
            preload="metadata"
          />
        </div>
      ) : item.type === "audio" ? (
        <div className="absolute inset-0 overflow-hidden rounded-(--radius-card)">
          <div className="h-full w-full flex items-center justify-center bg-surface-elevated">
            <Music className="h-16 w-16 text-muted" />
          </div>
        </div>
      ) : (
        <div className="absolute inset-0 overflow-hidden rounded-(--radius-card)">
          <img
            src={src}
            alt={item.name}
            className="h-full w-full object-cover pointer-events-none"
          />
        </div>
      )}
    </>
  );

  if (item.type === "video" || item.type === "audio") {
    return (
      <div className="flex flex-col gap-1">
        <div
          className={`group relative aspect-video w-full rounded-(--radius-card) bg-surface-elevated ${wrapperClass} ${dragClass} ${draggingClass} ${onClick ? "cursor-pointer" : ""} ${onReorder ? "cursor-grab active:cursor-grabbing" : ""} ${isFavorite ? "ring-2 ring-yellow-500" : ""}`}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onClick={onClick}
          onKeyDown={
            onClick ? (e) => e.key === "Enter" && onClick() : undefined
          }
          role={onClick ? "button" : undefined}
          tabIndex={onClick ? 0 : undefined}
          draggable={!!onReorder}
          onDragStart={onReorder ? handleDragStart : undefined}
          onDragEnd={onReorder ? handleDragEnd : undefined}
          onDragOver={onReorder ? handleDragOver : undefined}
          onDragLeave={onReorder ? handleDragLeave : undefined}
          onDrop={onReorder ? handleDrop : undefined}
        >
          {content}
        </div>
        <p
          className="text-xs text-foreground-muted truncate px-1"
          title={item.name}
        >
          {item.name}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <div
        className={`group relative aspect-square w-full rounded-(--radius-card) bg-surface-elevated ${wrapperClass} ${dragClass} ${draggingClass} ${onClick ? "cursor-pointer" : ""} ${onReorder ? "cursor-grab active:cursor-grabbing" : ""} ${isFavorite ? "ring-2 ring-yellow-500" : ""}`}
        onClick={onClick}
        onKeyDown={onClick ? (e) => e.key === "Enter" && onClick() : undefined}
        role={onClick ? "button" : undefined}
        tabIndex={onClick ? 0 : undefined}
        draggable={!!onReorder}
        onDragStart={onReorder ? handleDragStart : undefined}
        onDragEnd={onReorder ? handleDragEnd : undefined}
        onDragOver={onReorder ? handleDragOver : undefined}
        onDragLeave={onReorder ? handleDragLeave : undefined}
        onDrop={onReorder ? handleDrop : undefined}
      >
        {content}
      </div>
      <p
        className="text-xs text-foreground-muted truncate px-1"
        title={item.name}
      >
        {item.name}
      </p>
    </div>
  );
}
