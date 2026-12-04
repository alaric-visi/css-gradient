export type ColourFormat = 'hex' | 'rgba' | 'hsla' | 'rgb' | 'hsl' | 'oklch';

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export interface ParsedHex {
  /** Normalised opaque colour, always `#RRGGBB` in upper case. */
  hex: string;
  /** Alpha from 0 to 1 (1 when the input had no alpha digits). */
  alpha: number;
  /** True when the input carried its own alpha (`#RGBA` or `#RRGGBBAA`). */
  hasAlpha: boolean;
}

const HEX_RE = /^#?([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Rounds alpha to two decimal places and keeps it within 0–1. */
export function roundAlpha(alpha: number): number {
  return Math.round(clamp(alpha, 0, 1) * 100) / 100;
}

/** Parses `#RGB`, `#RGBA`, `#RRGGBB` or `#RRGGBBAA` (the `#` is optional). */
export function parseHex(input: string): ParsedHex | null {
  const match = HEX_RE.exec(input.trim());
  if (!match) return null;
  let digits = match[1];
  if (digits.length <= 4) {
    digits = digits
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const hasAlpha = digits.length === 8;
  return {
    hex: `#${digits.slice(0, 6).toUpperCase()}`,
    alpha: hasAlpha ? roundAlpha(parseInt(digits.slice(6), 16) / 255) : 1,
    hasAlpha,
  };
}

export function hexToRgb(hex: string): Rgb | null {
  const parsed = parseHex(hex);
  if (!parsed) return null;
  const n = parseInt(parsed.hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        h = ((b - r) / d + 2) / 6;
        break;
      default:
        h = ((r - g) / d + 4) / 6;
        break;
    }
  }

  return { h: Math.round(h * 360) % 360, s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function alphaToHexByte(alpha: number): string {
  return Math.round(clamp(alpha, 0, 1) * 255)
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
}

/** Hex string including alpha digits only when the colour is not fully opaque. */
export function toHexWithAlpha(hex: string, alpha: number): string {
  const parsed = parseHex(hex);
  if (!parsed) return hex;
  const a = roundAlpha(alpha);
  return a < 1 ? `${parsed.hex}${alphaToHexByte(a)}` : parsed.hex;
}

function round(n: number, places: number): number {
  const f = 10 ** places;
  return Math.round(n * f) / f;
}

function srgbChannelToLinear(v: number): number {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** sRGB → OKLCH (Björn Ottosson's OKLab matrices). L is 0–1, C is ~0–0.4, H in degrees. */
export function rgbToOklch({ r, g, b }: Rgb): { l: number; c: number; h: number } {
  const lr = srgbChannelToLinear(r);
  const lg = srgbChannelToLinear(g);
  const lb = srgbChannelToLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const c = Math.hypot(A, B);
  let h = (Math.atan2(B, A) * 180) / Math.PI;
  if (h < 0) h += 360;
  // Greys have no meaningful hue.
  return { l: L, c, h: c < 0.0002 ? 0 : h };
}

export function formatColour(hex: string, alpha: number, format: ColourFormat): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const a = roundAlpha(alpha);
  const slashAlpha = a < 1 ? ` / ${a}` : '';

  switch (format) {
    case 'rgba':
      return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${a})`;
    case 'hsla': {
      const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
      return `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${a})`;
    }
    case 'rgb':
      return `rgb(${rgb.r} ${rgb.g} ${rgb.b}${slashAlpha})`;
    case 'hsl': {
      const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
      return `hsl(${hsl.h} ${hsl.s}% ${hsl.l}%${slashAlpha})`;
    }
    case 'oklch': {
      const o = rgbToOklch(rgb);
      return `oklch(${round(o.l * 100, 1)}% ${round(o.c, 3)} ${round(o.h, 1)}${slashAlpha})`;
    }
    default:
      return toHexWithAlpha(hex, a);
  }
}

/** Mixes two colours in sRGB; `t` is 0 (all `a`) to 1 (all `b`). */
export function mixHex(a: string, b: string, t: number): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  if (!x || !y) return a;
  const k = clamp(t, 0, 1);
  const ch = (p: number, q: number) =>
    Math.round(p + (q - p) * k)
      .toString(16)
      .padStart(2, '0');
  return `#${ch(x.r, y.r)}${ch(x.g, y.g)}${ch(x.b, y.b)}`.toUpperCase();
}

export function randomHex(random: () => number = Math.random): string {
  const n = Math.floor(random() * 0x1000000);
  return `#${n.toString(16).padStart(6, '0').toUpperCase()}`;
}
