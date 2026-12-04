import { describe, expect, it } from 'vitest';
import { generateFullCSS, generateGradientCSS, positionToCss } from './css';
import { createDefaultState, createStop, DIRECTION_PRESETS, DIRECTIONS } from './model';
import type { GradientState } from './model';

const base = (overrides: Partial<GradientState> = {}): GradientState => ({
  ...createDefaultState(),
  ...overrides,
});

describe('generateGradientCSS', () => {
  it('matches the original output for the default gradient', () => {
    expect(generateFullCSS(base())).toBe('background: linear-gradient(135deg, #6366F1, #06B6D4);');
  });

  it('produces the original radial and conic output', () => {
    expect(generateGradientCSS(base({ style: 'radial' }))).toBe(
      'radial-gradient(circle at right bottom, #6366F1, #06B6D4)',
    );
    expect(generateGradientCSS(base({ style: 'conic' }))).toBe(
      'conic-gradient(from 135deg at right bottom, #6366F1, #06B6D4, #6366F1)',
    );
  });

  it.each(DIRECTIONS)('never emits undefined or NaN for direction %s', (d) => {
    for (const style of ['linear', 'radial', 'conic'] as const) {
      const css = generateGradientCSS(base({ style, ...DIRECTION_PRESETS[d] }));
      expect(css).not.toMatch(/undefined|NaN/);
    }
  });

  it('writes positions only when stops are unevenly spaced', () => {
    const even = base({
      stops: [createStop('#000000', 0), createStop('#888888', 50), createStop('#FFFFFF', 100)],
    });
    expect(generateGradientCSS(even)).toBe('linear-gradient(135deg, #000000, #888888, #FFFFFF)');

    const uneven = base({ stops: [createStop('#000000', 10), createStop('#FFFFFF', 70.25)] });
    expect(generateGradientCSS(uneven)).toBe('linear-gradient(135deg, #000000 10%, #FFFFFF 70.3%)');
  });

  it('sorts stops by position', () => {
    const state = base({ stops: [createStop('#FFFFFF', 80), createStop('#000000', 20)] });
    expect(generateGradientCSS(state)).toBe('linear-gradient(135deg, #000000 20%, #FFFFFF 80%)');
  });

  it('uses the chosen colour format and alpha', () => {
    const state = base({
      format: 'rgba',
      stops: [createStop('#FF0000', 0, 0.5), createStop('#0000FF', 100)],
    });
    expect(generateGradientCSS(state)).toBe(
      'linear-gradient(135deg, rgba(255, 0, 0, 0.5), rgba(0, 0, 255, 1))',
    );
  });
});

describe('positionToCss', () => {
  it('uses keywords where possible', () => {
    expect(positionToCss({ x: 50, y: 0 })).toBe('center top');
    expect(positionToCss({ x: 25, y: 100 })).toBe('25% bottom');
  });
});
