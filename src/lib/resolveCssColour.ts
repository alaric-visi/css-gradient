import { parseHex } from './gradient-lab/colour';

let ctx: CanvasRenderingContext2D | null | undefined;

/**
 * Uses the browser to understand any CSS colour (named colours, etc.) that the
 * importer's own parser doesn't. Returns null for anything that isn't sRGB-representable here.
 */
export function resolveCssColour(input: string): { hex: string; alpha: number } | null {
  if (typeof CSS === 'undefined' || !CSS.supports('color', input)) return null;
  ctx ??= document.createElement('canvas').getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#000000';
  ctx.fillStyle = input;
  const value = String(ctx.fillStyle);
  const hex = parseHex(value);
  if (hex) return { hex: hex.hex, alpha: hex.alpha };
  const m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/.exec(value);
  if (!m) return null;
  const [r, g, b] = [m[1], m[2], m[3]].map(Number);
  return {
    hex: `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase(),
    alpha: m[4] === undefined ? 1 : Number(m[4]),
  };
}
