import { describe, expect, it } from 'vitest';
import {
  createDefaultState,
  deserialiseState,
  directionFromState,
  MAX_STOPS,
  sanitiseState,
  serialiseState,
} from './model';

const stripIds = (state: ReturnType<typeof createDefaultState>) => serialiseState(state);

describe('sanitiseState', () => {
  it('falls back to defaults for garbage', () => {
    for (const raw of [null, 42, 'x', [], {}]) {
      expect(stripIds(sanitiseState(raw))).toEqual(stripIds(createDefaultState()));
    }
  });

  it('repairs individual invalid fields', () => {
    const state = sanitiseState({
      stops: [
        { colour: '#fff', position: 0 },
        { colour: 'nope' },
        { colour: '000', position: 900 },
      ],
      style: 'diagonal',
      format: 'rgba',
      angle: -90,
      position: { x: 'a', y: 150 },
    });
    expect(state.stops.map((s) => [s.colour, s.position])).toEqual([
      ['#FFFFFF', 0],
      ['#000000', 100],
    ]);
    expect(state.style).toBe('linear');
    expect(state.format).toBe('rgba');
    expect(state.angle).toBe(270);
    expect(state.position).toEqual({ x: 100, y: 100 });
  });

  it('needs at least two valid stops and caps the number of stops', () => {
    expect(sanitiseState({ stops: [{ colour: '#fff' }] }).stops).toHaveLength(2);
    const many = Array.from({ length: 20 }, () => ({ colour: '#123456' }));
    expect(sanitiseState({ stops: many }).stops).toHaveLength(MAX_STOPS);
  });

  it('spreads stops without positions evenly', () => {
    const state = sanitiseState({
      stops: [{ colour: '#000' }, { colour: '#555' }, { colour: '#fff' }],
    });
    expect(state.stops.map((s) => s.position)).toEqual([0, 50, 100]);
  });
});

describe('deserialiseState', () => {
  it('round-trips the current format', () => {
    const state = createDefaultState();
    const restored = deserialiseState(JSON.parse(JSON.stringify(serialiseState(state))));
    expect(restored && serialiseState(restored)).toEqual(serialiseState(state));
  });

  it('migrates the original two-colour format', () => {
    const state = deserialiseState({
      colour1: '#FF0000',
      colour2: '#0000FF',
      style: 'radial',
      format: 'hsla',
      direction: 'NW',
    });
    expect(state).not.toBeNull();
    expect(state!.stops.map((s) => s.colour)).toEqual(['#FF0000', '#0000FF']);
    expect(state!.style).toBe('radial');
    expect(state!.format).toBe('hsla');
    expect(directionFromState(state!)).toBe('NW');
  });

  it('returns null for unrecognised data', () => {
    expect(deserialiseState({ foo: 1 })).toBeNull();
    expect(deserialiseState('nope')).toBeNull();
  });
});
