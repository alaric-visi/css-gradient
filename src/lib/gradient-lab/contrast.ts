import { hexToRgb } from './colour';
import type { ColourStop } from './model';

/** WCAG 2 relative luminance of an opaque hex colour (0–1). */
export function relativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const channel = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

export function contrastRatio(l1: number, l2: number): number {
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

export type PanelTone = 'light' | 'dark';

/**
 * Chooses the control panel tone. "dark" means white text on a dark panel,
 * "light" means dark text on a light panel. We pick whichever text colour has
 * the better worst-case contrast against every colour stop in the gradient.
 */
export function pickPanelTone(stops: readonly Pick<ColourStop, 'colour'>[]): PanelTone {
  const luminances = stops.map((s) => relativeLuminance(s.colour));
  const worstWithWhite = Math.min(...luminances.map((l) => contrastRatio(1, l)));
  const worstWithBlack = Math.min(...luminances.map((l) => contrastRatio(0, l)));
  return worstWithBlack > worstWithWhite ? 'light' : 'dark';
}
