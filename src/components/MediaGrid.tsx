import { MediaCard } from './MediaCard';
import type { MediaItem } from '../electron';
import { Filter, FilterX } from 'lucide-react';

type MediaGridProps = {
  media: MediaItem[];
  favorites: string[];
  showFavoritesOnly: boolean;
  onToggleShowFavorites: () => void;
  onSelectItem: (index: number) => void;
  onDeleteItem: (index: number) => void;
  onConvertItem: (index: number) => void;
  onCombineItem: (index: number) => void;
  onDuplicateItem: (index: number) => void;
  onRenameItem: (index: number) => void;
  onDeleteFileItem: (index: number) => void;
  onToggleFavorite: (index: number) => void;
  onReorder: (from: number, to: number) => void;
};

export function MediaGrid({ media, favorites, showFavoritesOnly, onToggleShowFavorites, onSelectItem, onDeleteItem, onConvertItem, onCombineItem, onDuplicateItem, onRenameItem, onDeleteFileItem, onToggleFavorite, onReorder }: MediaGridProps) {
  const displayedMedia = showFavoritesOnly ? media.filter(item => favorites.includes(item.path)) : media;

  return (
    <div>
      <div className="mb-4 flex items-center justify-end">
        <button
          type="button"
          onClick={onToggleShowFavorites}
          className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm transition ${
            showFavoritesOnly
              ? 'bg-yellow-500/20 text-yellow-500 border border-yellow-500/30'
              : 'bg-surface-elevated text-foreground-muted hover:bg-surface hover:text-foreground border border-border'
          }`}
        >
          {showFavoritesOnly ? <FilterX className="h-4 w-4" /> : <Filter className="h-4 w-4" />}
          <span>{showFavoritesOnly ? 'Show All' : 'Show Favorites'}</span>
        </button>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {displayedMedia.map(item => {
          const originalIndex = media.indexOf(item);
          return (
            <MediaCard
              key={item.path}
              item={item}
              index={originalIndex}
              isFavorite={favorites.includes(item.path)}
              onClick={() => onSelectItem(originalIndex)}
              onDelete={() => onDeleteItem(originalIndex)}
              onConvert={() => onConvertItem(originalIndex)}
              onCombine={() => onCombineItem(originalIndex)}
              onDuplicate={() => onDuplicateItem(originalIndex)}
              onRename={() => onRenameItem(originalIndex)}
              onDeleteFile={() => onDeleteFileItem(originalIndex)}
              onToggleFavorite={() => onToggleFavorite(originalIndex)}
              onReorder={onReorder}
            />
          );
        })}
      </div>
    </div>
  );
}
