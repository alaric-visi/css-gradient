import { useCallback, useState } from 'react';
import {
  addToLibrary,
  loadLibrary,
  persistLibrary,
  removeFromLibrary,
  renameInLibrary,
  type SavedGradient,
} from '../lib/gradient-lab/library';
import type { GradientState } from '../lib/gradient-lab/model';

/** Saved gradients, persisted to localStorage. `persisted` is false if storage is full/blocked. */
export function useLibrary() {
  const [items, setItems] = useState<SavedGradient[]>(() => loadLibrary());
  const [persisted, setPersisted] = useState(true);

  const update = useCallback((next: SavedGradient[]) => {
    setItems(next);
    setPersisted(persistLibrary(next));
  }, []);

  return {
    items,
    persisted,
    save: (name: string, state: GradientState) => update(addToLibrary(items, name, state)),
    remove: (id: string) => update(removeFromLibrary(items, id)),
    rename: (id: string, name: string) => update(renameInLibrary(items, id, name)),
  };
}
