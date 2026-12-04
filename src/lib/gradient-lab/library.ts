import {
  deserialiseState,
  serialiseState,
  type GradientState,
  type SerialisedState,
} from './model';

export const LIBRARY_KEY = 'css-gradient-lab:library';
export const LIBRARY_LIMIT = 60;

export interface SavedGradient {
  id: string;
  name: string;
  savedAt: number;
  state: SerialisedState;
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function storage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadLibrary(store: StorageLike | null = storage()): SavedGradient[] {
  try {
    const raw = JSON.parse(store?.getItem(LIBRARY_KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((item): SavedGradient[] => {
      const state = deserialiseState(item?.state);
      if (!state || typeof item.name !== 'string') return [];
      return [
        {
          id:
            typeof item.id === 'string' ? item.id : `saved-${Math.random().toString(36).slice(2)}`,
          name: item.name.slice(0, 60),
          savedAt: typeof item.savedAt === 'number' ? item.savedAt : 0,
          state: serialiseState(state),
        },
      ];
    });
  } catch {
    return [];
  }
}

export function persistLibrary(
  items: SavedGradient[],
  store: StorageLike | null = storage(),
): boolean {
  try {
    store?.setItem(LIBRARY_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

export function addToLibrary(
  items: SavedGradient[],
  name: string,
  state: GradientState,
  now = Date.now(),
) {
  const entry: SavedGradient = {
    id: `saved-${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim().slice(0, 60) || 'Untitled gradient',
    savedAt: now,
    state: serialiseState(state),
  };
  return [entry, ...items].slice(0, LIBRARY_LIMIT);
}

export function removeFromLibrary(items: SavedGradient[], id: string) {
  return items.filter((item) => item.id !== id);
}

export function renameInLibrary(items: SavedGradient[], id: string, name: string) {
  return items.map((item) =>
    item.id === id ? { ...item, name: name.trim().slice(0, 60) || item.name } : item,
  );
}
