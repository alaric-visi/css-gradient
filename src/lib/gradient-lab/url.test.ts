import { describe, expect, it } from 'vitest';
import { createDefaultState, createStop, directionFromState, serialiseState } from './model';
import { stateFromSearchParams, stateToQueryString, stateToSearchParams } from './url';

const params = (s: string) => new URLSearchParams(s);

describe('URL state', () => {
  it('returns null when there are no gradient params', () => {
    expect(stateFromSearchParams(params('?utm_source=x'), createDefaultState())).toBeNull();
  });

  it('round-trips through the URL', () => {
    const state = {
      ...createDefaultState(),
      stops: [createStop('#112233', 0, 0.5), createStop('#445566', 30), createStop('#778899', 100)],
      style: 'conic' as const,
      format: 'hsla' as const,
      angle: 77,
      position: { x: 20, y: 80 },
    };
    const restored = stateFromSearchParams(stateToSearchParams(state), createDefaultState());
    expect(restored && serialiseState(restored)).toEqual(serialiseState(state));
  });

  it('keeps evenly spaced stops short', () => {
    expect(stateToSearchParams(createDefaultState()).get('stops')).toBe('6366F1,06B6D4');
  });

  it('keeps commas readable in the address bar', () => {
    expect(stateToQueryString(createDefaultState())).toBe(
      'stops=6366F1,06B6D4&style=linear&format=hex&angle=135&at=100,100',
    );
  });

  it('reads the original c1/c2/dir links', () => {
    const state = stateFromSearchParams(
      params('?c1=ff0000&c2=00ff00&style=radial&dir=W&format=rgba'),
      createDefaultState(),
    );
    expect(state!.stops.map((s) => s.colour)).toEqual(['#FF0000', '#00FF00']);
    expect(state!.style).toBe('radial');
    expect(state!.format).toBe('rgba');
    expect(directionFromState(state!)).toBe('W');
  });

  it('ignores invalid values instead of producing broken CSS', () => {
    const base = createDefaultState();
    const state = stateFromSearchParams(
      params('?dir=foo&style=bogus&angle=abc&stops=zzz,123456&at=x,y'),
      base,
    );
    expect(serialiseState(state!)).toEqual(serialiseState(base));
  });
});
