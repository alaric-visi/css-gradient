import { useCallback, useState } from 'react';

export const PREVIEW_MODES = ['fill', 'card', 'phone'] as const;
export type PreviewMode = (typeof PREVIEW_MODES)[number];

const KEY = 'css-gradient-lab:preview';

function read(): { mode: PreviewMode; checker: boolean } {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return {
      mode: (PREVIEW_MODES as readonly string[]).includes(raw.mode) ? raw.mode : 'fill',
      checker: raw.checker === true,
    };
  } catch {
    return { mode: 'fill', checker: false };
  }
}

/** How the gradient is previewed (full screen, card, phone) and whether a checkerboard shows through. */
export function usePreviewMode() {
  const [value, setValue] = useState(read);
  const update = useCallback((next: Partial<{ mode: PreviewMode; checker: boolean }>) => {
    setValue((prev) => {
      const merged = { ...prev, ...next };
      try {
        localStorage.setItem(KEY, JSON.stringify(merged));
      } catch {
        // Not persisted; the choice still applies for this visit.
      }
      return merged;
    });
  }, []);
  const cycle = useCallback(
    () =>
      setValue((prev) => {
        const mode = PREVIEW_MODES[(PREVIEW_MODES.indexOf(prev.mode) + 1) % PREVIEW_MODES.length];
        try {
          localStorage.setItem(KEY, JSON.stringify({ ...prev, mode }));
        } catch {
          // ignore
        }
        return { ...prev, mode };
      }),
    [],
  );
  return { ...value, update, cycle };
}
