import { deserialiseState, serialiseState, type GradientState } from './model';

export const STORAGE_KEY = 'css-gradient-lab:state';
/** Key used before the v2 model; read once and then removed. */
export const LEGACY_STORAGE_KEY = 'gradient-lab-config';

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function defaultStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    // Access can throw (e.g. blocked storage in private modes).
    return null;
  }
}

export function loadState(storage: StorageLike | null = defaultStorage()): GradientState | null {
  if (!storage) return null;
  for (const key of [STORAGE_KEY, LEGACY_STORAGE_KEY]) {
    try {
      const raw = storage.getItem(key);
      if (!raw) continue;
      const state = deserialiseState(JSON.parse(raw));
      if (state) return state;
    } catch {
      // Corrupt JSON: ignore and try the next key / fall back to defaults.
    }
  }
  return null;
}

export function saveState(
  state: GradientState,
  storage: StorageLike | null = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(serialiseState(state)));
    storage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Quota exceeded or storage unavailable: the app keeps working without persistence.
  }
}
