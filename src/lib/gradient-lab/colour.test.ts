import { describe, expect, it } from 'vitest';
import { formatColour, hexToRgb, parseHex, randomHex, rgbToHsl, toHexWithAlpha } from './colour';

describe('parseHex', () => {
  it.each([
    ['#6366f1', '#6366F1', 1, false],
    ['6366F1', '#6366F1', 1, false],
    ['#abc', '#AABBCC', 1, false],
    ['#abc8', '#AABBCC', 0.53, true],
    ['#6366F180', '#6366F1', 0.5, true],
    ['  #FFFFFF ', '#FFFFFF', 1, false],
  ])('parses %s', (input, hex, alpha, hasAlpha) => {
    expect(parseHex(input)).toEqual({ hex, alpha, hasAlpha });
  });

  it.each(['', '#', '#12', '#12345', '#1234567', '#GGGGGG', 'red', '#123456789'])(
    'rejects %j',
    (input) => {
      expect(parseHex(input)).toBeNull();
    },
  );
});

describe('conversions', () => {
  it('converts hex to rgb', () => {
    expect(hexToRgb('#6366F1')).toEqual({ r: 99, g: 102, b: 241 });
    expect(hexToRgb('nope')).toBeNull();
  });

  it('converts rgb to hsl', () => {
    expect(rgbToHsl(255, 0, 0)).toEqual({ h: 0, s: 100, l: 50 });
    expect(rgbToHsl(0, 0, 255)).toEqual({ h: 240, s: 100, l: 50 });
    expect(rgbToHsl(128, 128, 128)).toEqual({ h: 0, s: 0, l: 50 });
  });
});

describe('formatColour', () => {
  it('formats opaque colours like the original app', () => {
    expect(formatColour('#6366f1', 1, 'hex')).toBe('#6366F1');
    expect(formatColour('#6366F1', 1, 'rgba')).toBe('rgba(99, 102, 241, 1)');
    expect(formatColour('#FF0000', 1, 'hsla')).toBe('hsla(0, 100%, 50%, 1)');
  });

  it('includes alpha', () => {
    expect(formatColour('#6366F1', 0.5, 'hex')).toBe('#6366F180');
    expect(formatColour('#6366F1', 0.5, 'rgba')).toBe('rgba(99, 102, 241, 0.5)');
    expect(toHexWithAlpha('#6366F1', 1)).toBe('#6366F1');
  });
});

describe('randomHex', () => {
  it('always returns a valid 6-digit colour', () => {
    expect(randomHex(() => 0)).toBe('#000000');
    expect(randomHex(() => 0.99999999)).toBe('#FFFFFF');
    for (let i = 0; i < 100; i++) expect(parseHex(randomHex())).not.toBeNull();
  });
});
