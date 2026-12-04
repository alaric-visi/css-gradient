import { describe, expect, it } from 'vitest';
import { contrastRatio, pickPanelTone, relativeLuminance } from './contrast';

describe('contrast', () => {
  it('computes WCAG luminance and ratios', () => {
    expect(relativeLuminance('#FFFFFF')).toBeCloseTo(1);
    expect(relativeLuminance('#000000')).toBe(0);
    expect(contrastRatio(1, 0)).toBeCloseTo(21);
  });

  it('uses a dark panel for dark gradients and a light panel for bright ones', () => {
    expect(pickPanelTone([{ colour: '#1E1B4B' }, { colour: '#6366F1' }])).toBe('dark');
    expect(pickPanelTone([{ colour: '#FEF08A' }, { colour: '#A7F3D0' }])).toBe('light');
  });

  it('protects the worst-case stop', () => {
    // A single very bright stop should not flip a mostly dark gradient if white still wins overall.
    expect(pickPanelTone([{ colour: '#000000' }, { colour: '#FFFF00' }])).toBe('dark');
  });
});
