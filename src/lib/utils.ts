import type { MediaItem } from '../electron';

export function toFileUrl(path: string): string {
  return 'file:///' + path.replace(/\\/g, '/');
}

export function pathToMediaItem(filePath: string): MediaItem {
  const name = filePath.replace(/^.*[/\\]/, '');
  let type: 'video' | 'image' | 'audio';
  if (/\.(mp4|webm|mkv)$/i.test(name)) type = 'video';
  else if (/\.(mp3|wav|ogg|flac|m4a|aac)$/i.test(name)) type = 'audio';
  else type = 'image';
  return { name, path: filePath, type };
}

export function shuffleIndices(n: number): number[] {
  const out = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Move item at `from` to index `to`. Returns new array. */
export function reorderMedia<T>(arr: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= arr.length || to >= arr.length) return arr;
  const next = [...arr];
  const [removed] = next.splice(from, 1);
  next.splice(to, 0, removed);
  return next;
}

/** Map old media index to new index after removing the item at `deletedIndex`. */
export function indexAfterDelete(oldIndex: number, deletedIndex: number): number {
  if (oldIndex < deletedIndex) return oldIndex;
  if (oldIndex === deletedIndex) return -1;
  return oldIndex - 1;
}

/** Map old media index to new index after reordering: item at `from` moved to `to`. */
export function indexAfterReorder(oldIndex: number, from: number, to: number): number {
  if (from === to) return oldIndex;
  if (oldIndex === from) return to;
  if (from < to) {
    if (oldIndex > from && oldIndex <= to) return oldIndex - 1;
    return oldIndex;
  }
  if (oldIndex >= to && oldIndex < from) return oldIndex + 1;
  return oldIndex;
}
