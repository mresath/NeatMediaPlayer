import { MediaCard } from './MediaCard';
import type { MediaItem } from '../electron';

type MediaGridProps = {
  media: MediaItem[];
  onSelectItem: (index: number) => void;
  onDeleteItem: (index: number) => void;
  onConvertItem: (index: number) => void;
  onCombineItem: (index: number) => void;
  onDuplicateItem: (index: number) => void;
  onRenameItem: (index: number) => void;
  onDeleteFileItem: (index: number) => void;
  onReorder: (from: number, to: number) => void;
};

export function MediaGrid({ media, onSelectItem, onDeleteItem, onConvertItem, onCombineItem, onDuplicateItem, onRenameItem, onDeleteFileItem, onReorder }: MediaGridProps) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {media.map((item, index) => (
        <MediaCard
          key={item.path}
          item={item}
          index={index}
          onClick={() => onSelectItem(index)}
          onDelete={() => onDeleteItem(index)}
          onConvert={() => onConvertItem(index)}
          onCombine={() => onCombineItem(index)}
          onDuplicate={() => onDuplicateItem(index)}
          onRename={() => onRenameItem(index)}
          onDeleteFile={() => onDeleteFileItem(index)}
          onReorder={onReorder}
        />
      ))}
    </div>
  );
}
