import { useEffect, useRef } from 'react';

export interface Shortcut {
  /** `KeyboardEvent.key` value, compared case-insensitively. */
  key: string;
  /** Requires ⌘ on macOS / Ctrl elsewhere. */
  mod?: boolean;
  shift?: boolean;
  /** Also fire when Shift is held (for keys like arrows where Shift changes the step). */
  anyShift?: boolean;
  handler: (event: KeyboardEvent) => void;
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

/**
 * Global shortcuts that stay out of the way: they are ignored while typing in a field,
 * while a modal dialog is open, and Space is left alone on buttons/links.
 */
export function useKeyboardShortcuts(shortcuts: Shortcut[], enabled = true) {
  const ref = useRef(shortcuts);
  useEffect(() => {
    ref.current = shortcuts;
  });

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      if (document.querySelector('dialog[open]')) return;
      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      if (
        key === ' ' &&
        event.target instanceof HTMLElement &&
        event.target.closest('button, a, [role="tab"]')
      ) {
        return;
      }
      const match = ref.current.find(
        (s) =>
          s.key.toLowerCase() === key &&
          !!s.mod === mod &&
          (s.anyShift || !!s.shift === event.shiftKey),
      );
      if (!match) return;
      event.preventDefault();
      match.handler(event);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled]);
}
