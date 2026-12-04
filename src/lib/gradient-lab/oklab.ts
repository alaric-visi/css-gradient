import { clamp, hexToRgb, mixHex, roundAlpha, type Rgb } from './colour';
import type { HueMethod, Interpolation } from './model';

export interface Oklab {
  l: number;
  a: number;
  b: number;
}

const toLinear = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export function rgbToOklab({ r, g, b }: Rgb): Oklab {
  const lr = toLinear(r);
  const lg = toLinear(g);
  const lb = toLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

/** OKLab → sRGB as 0–1 floats, *not* clamped (values outside 0–1 are out of gamut). */
export function oklabToLinearSrgb({ l: L, a, b }: Oklab): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function inGamut(lin: [number, number, number]) {
  return lin.every((c) => c >= -1e-4 && c <= 1 + 1e-4);
}

function linearToHex(lin: [number, number, number]): string {
  return `#${lin
    .map((c) =>
      Math.round(clamp(fromLinear(clamp(c, 0, 1)), 0, 1) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
    .toUpperCase()}`;
}

export function oklabToHex(lab: Oklab): string {
  return linearToHex(oklabToLinearSrgb(lab));
}

/** OKLCH → hex, reducing chroma (keeping lightness and hue) until it fits in sRGB. */
export function oklchToHex(l: number, c: number, h: number): string {
  const rad = (h * Math.PI) / 180;
  const at = (chroma: number): [number, number, number] =>
    oklabToLinearSrgb({ l, a: chroma * Math.cos(rad), b: chroma * Math.sin(rad) });
  if (inGamut(at(c))) return linearToHex(at(c));
  let lo = 0;
  let hi = c;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(at(mid))) lo = mid;
    else hi = mid;
  }
  return linearToHex(at(lo));
}

export function oklabToOklch({ l, a, b }: Oklab) {
  const c = Math.hypot(a, b);
  let h = (Math.atan2(b, a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { l, c, h };
}

export interface ColourWithAlpha {
  colour: string;
  alpha: number;
}

/**
 * Mixes two colours the way CSS does for the chosen interpolation space.
 * `t` is 0 (all `a`) to 1 (all `b`).
 */
export function mixInSpace(
  a: ColourWithAlpha,
  b: ColourWithAlpha,
  t: number,
  space: Interpolation,
  hue: HueMethod = 'shorter',
): ColourWithAlpha {
  const alpha = roundAlpha(a.alpha + (b.alpha - a.alpha) * t);
  if (space === 'srgb') return { colour: mixHex(a.colour, b.colour, t), alpha };
  const x = rgbToOklab(hexToRgb(a.colour) ?? { r: 0, g: 0, b: 0 });
  const y = rgbToOklab(hexToRgb(b.colour) ?? { r: 0, g: 0, b: 0 });
  if (space === 'oklab') {
    return {
      colour: oklabToHex({
        l: x.l + (y.l - x.l) * t,
        a: x.a + (y.a - x.a) * t,
        b: x.b + (y.b - x.b) * t,
      }),
      alpha,
    };
  }
  const p = oklabToOklch(x);
  const q = oklabToOklch(y);
  // Greys have no hue ("powerless"), so they take the other colour's hue.
  const ACHROMATIC = 0.0002;
  if (p.c < ACHROMATIC) p.h = q.h;
  if (q.c < ACHROMATIC) q.h = p.h;
  let dh = q.h - p.h;
  if (hue === 'shorter') {
    if (dh > 180) dh -= 360;
    else if (dh < -180) dh += 360;
  } else if (dh > 0 && dh < 180) dh -= 360;
  else if (dh > -180 && dh <= 0) dh += 360;
  const h = p.h + dh * t;
  const c = p.c + (q.c - p.c) * t;
  const l = p.l + (q.l - p.l) * t;
  const rad = (h * Math.PI) / 180;
  return { colour: oklabToHex({ l, a: c * Math.cos(rad), b: c * Math.sin(rad) }), alpha };
}
