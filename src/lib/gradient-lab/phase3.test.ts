import { describe, expect, it } from 'vitest';
import { formatColour, mixHex, rgbToOklch } from './colour';
import { generateFullCSS, generateGradientCSS } from './css';
import {
  colourAt,
  createDefaultState,
  createStop,
  largestGapMidpoint,
  MAX_STOPS,
  serialiseState,
  type GradientState,
} from './model';
import { gradientReducer } from './reducer';
import { historyReducer, createHistory } from './history';
import { stateFromSearchParams, stateToSearchParams } from './url';

const base = (o: Partial<GradientState> = {}): GradientState => ({ ...createDefaultState(), ...o });

describe('modern colour formats', () => {
  it('converts to OKLCH', () => {
    const red = rgbToOklch({ r: 255, g: 0, b: 0 });
    expect(red.l).toBeCloseTo(0.628, 3);
    expect(red.c).toBeCloseTo(0.2577, 3);
    expect(red.h).toBeCloseTo(29.23, 1);
    expect(rgbToOklch({ r: 128, g: 128, b: 128 }).h).toBe(0);
  });

  it('formats rgb(), hsl() and oklch() with optional alpha', () => {
    expect(formatColour('#6366F1', 1, 'rgb')).toBe('rgb(99 102 241)');
    expect(formatColour('#6366F1', 0.5, 'rgb')).toBe('rgb(99 102 241 / 0.5)');
    expect(formatColour('#FF0000', 1, 'hsl')).toBe('hsl(0 100% 50%)');
    expect(formatColour('#FF0000', 1, 'oklch')).toBe('oklch(62.8% 0.258 29.2)');
    expect(formatColour('#FFFFFF', 0.25, 'oklch')).toBe('oklch(100% 0 0 / 0.25)');
  });

  it('mixes colours', () => {
    expect(mixHex('#000000', '#FFFFFF', 0.5)).toBe('#808080');
  });
});

describe('Phase 3 CSS output', () => {
  it('adds an interpolation clause with a plain fallback line', () => {
    expect(generateFullCSS(base({ interpolation: 'oklch' }))).toBe(
      'background: linear-gradient(135deg, #6366F1, #06B6D4);\n' +
        'background: linear-gradient(in oklch 135deg, #6366F1, #06B6D4);',
    );
    expect(
      generateGradientCSS(base({ interpolation: 'oklch', hue: 'longer', style: 'conic' })),
    ).toBe(
      'conic-gradient(in oklch longer hue from 135deg at right bottom, #6366F1, #06B6D4, #6366F1)',
    );
    // Longer hue only applies to oklch.
    expect(generateGradientCSS(base({ interpolation: 'oklab', hue: 'longer' }))).toBe(
      'linear-gradient(in oklab 135deg, #6366F1, #06B6D4)',
    );
  });

  it('falls back to hex when the format is oklch', () => {
    expect(generateFullCSS(base({ format: 'oklch' })).split('\n')[0]).toBe(
      'background: linear-gradient(135deg, #6366F1, #06B6D4);',
    );
  });

  it('writes radial shape, size and repeating', () => {
    expect(
      generateGradientCSS(base({ style: 'radial', shape: 'ellipse', size: 'closest-side' })),
    ).toBe('radial-gradient(ellipse closest-side at right bottom, #6366F1, #06B6D4)');
    const rep = base({
      repeating: true,
      stops: [createStop('#000000', 0), createStop('#FFFFFF', 20)],
    });
    expect(generateGradientCSS(rep)).toBe(
      'repeating-linear-gradient(135deg, #000000 0%, #FFFFFF 20%)',
    );
  });
});

describe('stop helpers', () => {
  const stops = [createStop('#000000', 0), createStop('#FFFFFF', 100)];
  it('finds the colour at a position', () => {
    expect(colourAt(stops, 50)).toEqual({ colour: '#808080', alpha: 1 });
    expect(colourAt(stops, -5).colour).toBe('#000000');
  });
  it('finds the largest gap', () => {
    expect(largestGapMidpoint([...stops, createStop('#888888', 20)])).toBe(60);
  });
});

describe('Phase 3 reducer actions', () => {
  it('adds, moves and removes stops within limits', () => {
    let s = base();
    const stop = createStop('#123456', 40);
    s = gradientReducer(s, { type: 'addStop', stop });
    expect(s.stops).toHaveLength(3);
    s = gradientReducer(s, { type: 'setStopPosition', id: stop.id, position: 150 });
    expect(s.stops.find((x) => x.id === stop.id)!.position).toBe(100);
    s = gradientReducer(s, { type: 'removeStop', id: stop.id });
    expect(s.stops).toHaveLength(2);
    expect(gradientReducer(s, { type: 'removeStop', id: s.stops[0].id })).toBe(s);
    for (let i = 0; i < 20; i++)
      s = gradientReducer(s, { type: 'addStop', stop: createStop('#000000', i) });
    expect(s.stops).toHaveLength(MAX_STOPS);
  });

  it('rejects invalid stops and options', () => {
    const s = base();
    expect(
      gradientReducer(s, { type: 'addStop', stop: { ...createStop('#000', 5), colour: 'nope' } }),
    ).toBe(s);
    expect(gradientReducer(s, { type: 'setOptions', options: { shape: 'blob' as never } })).toBe(s);
    expect(gradientReducer(s, { type: 'setOptions', options: { shape: 'circle' } })).toBe(s);
    expect(gradientReducer(s, { type: 'setOptions', options: { shape: 'ellipse' } }).shape).toBe(
      'ellipse',
    );
  });

  it('clamps and rounds the centre', () => {
    const s = gradientReducer(base(), { type: 'setCentre', position: { x: 33.6, y: 140 } });
    expect(s.position).toEqual({ x: 34, y: 100 });
  });

  it('merges a stop drag into one undo step', () => {
    let h = createHistory(base());
    const id = h.present.stops[1].id;
    for (let i = 0; i < 10; i++) {
      h = historyReducer(h, {
        type: 'apply',
        action: { type: 'setStopPosition', id, position: 90 - i },
        at: i * 16,
      });
    }
    expect(h.past).toHaveLength(1);
  });
});

describe('Phase 3 URL', () => {
  it('round-trips options and keeps default links short', () => {
    const state = base({
      repeating: true,
      shape: 'ellipse',
      size: 'closest-corner',
      interpolation: 'oklch',
      hue: 'longer',
      format: 'oklch',
    });
    const params = stateToSearchParams(state);
    expect(params.get('in')).toBe('oklch');
    const restored = stateFromSearchParams(params, base());
    expect(serialiseState(restored!)).toEqual(serialiseState(state));
    expect(stateToSearchParams(base()).has('rep')).toBe(false);
  });

  it('treats options missing from a shared link as defaults', () => {
    const saved = base({ interpolation: 'oklch', repeating: true });
    const restored = stateFromSearchParams(new URLSearchParams('stops=000000,FFFFFF'), saved)!;
    expect(restored.interpolation).toBe('srgb');
    expect(restored.repeating).toBe(false);
  });
});
