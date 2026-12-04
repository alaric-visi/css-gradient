import { useCallback, useEffect, useReducer } from 'react';
import { resolveInitialState, type GradientAction } from '../lib/gradient-lab/reducer';
import { createHistory, historyReducer } from '../lib/gradient-lab/history';
import { saveState } from '../lib/gradient-lab/storage';
import { stateToQueryString } from '../lib/gradient-lab/url';

/**
 * Single source of truth for the gradient, with undo/redo.
 * Initial state comes from the URL, then localStorage, then defaults; every change
 * is saved and mirrored into the URL so the address bar is always a shareable link.
 */
export function useGradientState() {
  const [history, dispatchHistory] = useReducer(historyReducer, undefined, () =>
    createHistory(resolveInitialState(typeof window !== 'undefined' ? window.location.search : '')),
  );
  const state = history.present;

  useEffect(() => {
    saveState(state);
    const { pathname, hash } = window.location;
    window.history.replaceState(
      window.history.state,
      '',
      `${pathname}?${stateToQueryString(state)}${hash}`,
    );
  }, [state]);

  const dispatch = useCallback(
    (action: GradientAction) => dispatchHistory({ type: 'apply', action, at: Date.now() }),
    [],
  );
  const undo = useCallback(() => dispatchHistory({ type: 'undo' }), []);
  const redo = useCallback(() => dispatchHistory({ type: 'redo' }), []);

  return {
    state,
    dispatch,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}
