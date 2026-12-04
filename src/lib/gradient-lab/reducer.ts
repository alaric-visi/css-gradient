import { clamp, parseHex, roundAlpha } from './colour';
import { harmoniousPalette, pleasantColour } from './harmony';
import {
  createDefaultState,
  DIRECTION_PRESETS,
  MAX_STOPS,
  MIN_STOPS,
  normaliseAngle,
  sanitiseState,
} from './model';
import type {
  ColourFormat,
  ColourStop,
  Direction,
  GradientOptions,
  GradientState,
  GradientStyle,
  Point,
} from './model';
import { stateFromSearchParams } from './url';
import { loadState } from './storage';

export type GradientAction =
  | { type: 'setStopColour'; id: string; colour: string }
  | { type: 'setStopAlpha'; id: string; alpha: number }
  | { type: 'randomiseStop'; id: string }
  | { type: 'randomiseAll' }
  | { type: 'setStyle'; style: GradientStyle }
  | { type: 'setFormat'; format: ColourFormat }
  | { type: 'setDirection'; direction: Direction }
  | { type: 'setAngle'; angle: number }
  | { type: 'addStop'; stop: ColourStop }
  | { type: 'removeStop'; id: string }
  | { type: 'setStopPosition'; id: string; position: number }
  | { type: 'setCentre'; position: Point }
  | { type: 'setOptions'; options: Partial<GradientOptions> }
  | { type: 'replace'; state: GradientState };

function pick<T, K extends keyof T>(obj: T, keys: K[]): Pick<T, K> {
  return Object.fromEntries(keys.map((k) => [k, obj[k]])) as Pick<T, K>;
}

export function gradientReducer(
  state: GradientState,
  action: GradientAction,
  random: () => number = Math.random,
): GradientState {
  switch (action.type) {
    case 'setStopColour': {
      const parsed = parseHex(action.colour);
      if (!parsed) return state;
      return {
        ...state,
        stops: state.stops.map((s) =>
          s.id === action.id
            ? { ...s, colour: parsed.hex, alpha: parsed.hasAlpha ? parsed.alpha : s.alpha }
            : s,
        ),
      };
    }
    case 'setStopAlpha':
      if (!Number.isFinite(action.alpha)) return state;
      return {
        ...state,
        stops: state.stops.map((s) =>
          s.id === action.id ? { ...s, alpha: roundAlpha(action.alpha) } : s,
        ),
      };
    case 'randomiseStop':
      return {
        ...state,
        stops: state.stops.map((s) =>
          s.id === action.id ? { ...s, colour: pleasantColour(random) } : s,
        ),
      };
    case 'randomiseAll': {
      const palette = harmoniousPalette(state.stops.length, random);
      const order = [...state.stops].sort((a, b) => a.position - b.position).map((s) => s.id);
      return {
        ...state,
        stops: state.stops.map((s) => ({ ...s, colour: palette[order.indexOf(s.id)] })),
      };
    }
    case 'setStyle':
      return state.style === action.style ? state : { ...state, style: action.style };
    case 'setFormat':
      return state.format === action.format ? state : { ...state, format: action.format };
    case 'setDirection': {
      const preset = DIRECTION_PRESETS[action.direction];
      return { ...state, angle: preset.angle, position: { ...preset.position } };
    }
    case 'setAngle':
      if (!Number.isFinite(action.angle)) return state;
      return { ...state, angle: normaliseAngle(action.angle) };
    case 'addStop': {
      if (state.stops.length >= MAX_STOPS) return state;
      const parsed = parseHex(action.stop.colour);
      if (!parsed || !Number.isFinite(action.stop.position)) return state;
      const stop: ColourStop = {
        id: action.stop.id,
        colour: parsed.hex,
        alpha: roundAlpha(Number.isFinite(action.stop.alpha) ? action.stop.alpha : 1),
        position: Math.round(clamp(action.stop.position, 0, 100) * 10) / 10,
      };
      return { ...state, stops: [...state.stops, stop] };
    }
    case 'removeStop':
      if (state.stops.length <= MIN_STOPS) return state;
      return { ...state, stops: state.stops.filter((s) => s.id !== action.id) };
    case 'setStopPosition': {
      if (!Number.isFinite(action.position)) return state;
      const position = Math.round(clamp(action.position, 0, 100) * 10) / 10;
      return {
        ...state,
        stops: state.stops.map((s) => (s.id === action.id ? { ...s, position } : s)),
      };
    }
    case 'setCentre': {
      const { x, y } = action.position;
      if (!Number.isFinite(x) || !Number.isFinite(y)) return state;
      const r = (n: number) => Math.round(clamp(n, 0, 100));
      return { ...state, position: { x: r(x), y: r(y) } };
    }
    case 'setOptions': {
      const next = sanitiseState({ ...state, ...action.options }, state);
      const keys = Object.keys(action.options) as (keyof GradientOptions)[];
      return keys.every((k) => next[k] === state[k]) ? state : { ...state, ...pick(next, keys) };
    }
    case 'replace':
      return sanitiseState(action.state, state);
    default:
      return state;
  }
}

/** URL parameters win over saved state, which wins over the defaults. */
export function resolveInitialState(
  search: string,
  saved: GradientState | null = loadState(),
): GradientState {
  const base = saved ?? createDefaultState();
  return stateFromSearchParams(new URLSearchParams(search), base) ?? base;
}
