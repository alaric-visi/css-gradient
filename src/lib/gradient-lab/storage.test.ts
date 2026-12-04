import { describe, expect, it } from 'vitest';
import { createDefaultState, serialiseState } from './model';
import { LEGACY_STORAGE_KEY, loadState, saveState, STORAGE_KEY } from './storage';
import { gradientReducer, resolveInitialState } from './reducer';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  };
}

describe('storage', () => {
  it('survives corrupt JSON', () => {
    expect(loadState(memoryStorage({ [STORAGE_KEY]: '{not json' }))).toBeNull();
  });

  it('migrates the legacy key and removes it on save', () => {
    const storage = memoryStorage({
      [LEGACY_STORAGE_KEY]: JSON.stringify({ colour1: '#FF0000', colour2: '#0000FF' }),
    });
    const state = loadState(storage);
    expect(state!.stops.map((s) => s.colour)).toEqual(['#FF0000', '#0000FF']);
    saveState(state!, storage);
    expect(storage.data.has(LEGACY_STORAGE_KEY)).toBe(false);
    expect(JSON.parse(storage.data.get(STORAGE_KEY)!).version).toBe(2);
  });

  it('does not throw when storage is full', () => {
    const storage = {
      ...memoryStorage(),
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(() => saveState(createDefaultState(), storage)).not.toThrow();
  });
});

describe('resolveInitialState', () => {
  it('prefers URL over saved state over defaults', () => {
    const saved = { ...createDefaultState(), style: 'radial' as const };
    expect(resolveInitialState('', null).style).toBe('linear');
    expect(resolveInitialState('', saved).style).toBe('radial');
    expect(resolveInitialState('?style=conic', saved).style).toBe('conic');
  });
});

describe('gradientReducer', () => {
  const state = createDefaultState();
  const id = state.stops[0].id;

  it('ignores invalid colours', () => {
    expect(gradientReducer(state, { type: 'setStopColour', id, colour: '#12' })).toBe(state);
  });

  it('keeps alpha unless the new colour carries its own', () => {
    const half = gradientReducer(state, { type: 'setStopAlpha', id, alpha: 0.5 });
    expect(
      gradientReducer(half, { type: 'setStopColour', id, colour: '#ffffff' }).stops[0],
    ).toMatchObject({
      colour: '#FFFFFF',
      alpha: 0.5,
    });
    expect(
      gradientReducer(half, { type: 'setStopColour', id, colour: '#ffffff40' }).stops[0].alpha,
    ).toBe(0.25);
  });

  it('applies direction presets', () => {
    const next = gradientReducer(state, { type: 'setDirection', direction: 'N' });
    expect(next.angle).toBe(0);
    expect(next.position).toEqual({ x: 50, y: 0 });
  });

  it('replaces state safely', () => {
    const next = gradientReducer(state, { type: 'replace', state: { bogus: true } as never });
    expect(serialiseState(next)).toEqual(serialiseState(state));
  });
});
