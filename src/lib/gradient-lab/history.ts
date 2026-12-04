import { gradientReducer, type GradientAction } from './reducer';
import type { GradientState } from './model';

export const HISTORY_LIMIT = 100;
/** Changes of the same kind closer together than this merge into one undo step. */
export const COALESCE_MS = 600;

export interface GradientHistory {
  past: GradientState[];
  present: GradientState;
  future: GradientState[];
  lastKey: string | null;
  lastAt: number;
}

export type HistoryAction =
  { type: 'apply'; action: GradientAction; at: number } | { type: 'undo' } | { type: 'redo' };

export function createHistory(present: GradientState): GradientHistory {
  return { past: [], present, future: [], lastKey: null, lastAt: 0 };
}

/**
 * Continuous edits (dragging the colour picker, holding an arrow key) produce many
 * actions; they share a key so they collapse into a single undo step.
 */
function coalesceKey(action: GradientAction): string | null {
  switch (action.type) {
    case 'setStopColour':
    case 'setStopAlpha':
    case 'setStopPosition':
      return `${action.type}:${action.id}`;
    case 'setAngle':
    case 'setCentre':
      return action.type;
    default:
      return null;
  }
}

export function historyReducer(history: GradientHistory, action: HistoryAction): GradientHistory {
  switch (action.type) {
    case 'undo': {
      if (history.past.length === 0) return history;
      return {
        past: history.past.slice(0, -1),
        present: history.past[history.past.length - 1],
        future: [history.present, ...history.future],
        lastKey: null,
        lastAt: 0,
      };
    }
    case 'redo': {
      if (history.future.length === 0) return history;
      return {
        past: [...history.past, history.present],
        present: history.future[0],
        future: history.future.slice(1),
        lastKey: null,
        lastAt: 0,
      };
    }
    case 'apply': {
      const next = gradientReducer(history.present, action.action);
      if (next === history.present) return history;
      const key = coalesceKey(action.action);
      if (key !== null && key === history.lastKey && action.at - history.lastAt < COALESCE_MS) {
        return { ...history, present: next, future: [], lastAt: action.at };
      }
      return {
        past: [...history.past, history.present].slice(-HISTORY_LIMIT),
        present: next,
        future: [],
        lastKey: key,
        lastAt: action.at,
      };
    }
    default:
      return history;
  }
}
