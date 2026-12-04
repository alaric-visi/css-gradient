/**
 * Parses an existing CSS gradient (e.g. pasted from a stylesheet) into editor state.
 * Supports linear/radial/conic, repeating-, `in <space>`, %-positioned stops and the
 * common colour syntaxes. Anything unsupported is skipped with a warning.
 */
import { clamp, parseHex, roundAlpha, type ColourFormat } from './colour';
import {
  createDefaultState,
  DEFAULT_OPTIONS,
  evenPositions,
  isOneOf,
  INTERPOLATIONS,
  MAX_STOPS,
  RADIAL_SIZES,
  sanitiseState,
  type GradientState,
  type Point,
} from './model';
import { oklchToHex } from './oklab';

export interface ParsedColour {
  hex: string;
  alpha: number;
  format: ColourFormat;
}

export type ColourResolver = (input: string) => { hex: string; alpha: number } | null;

export type ParseResult =
  { ok: true; state: GradientState; warnings: string[] } | { ok: false; error: string };

const NAMED: Record<string, string> = {
  black: '#000000',
  white: '#FFFFFF',
  red: '#FF0000',
  green: '#008000',
  lime: '#00FF00',
  blue: '#0000FF',
  yellow: '#FFFF00',
  cyan: '#00FFFF',
  aqua: '#00FFFF',
  magenta: '#FF00FF',
  fuchsia: '#FF00FF',
  orange: '#FFA500',
  purple: '#800080',
  pink: '#FFC0CB',
  gray: '#808080',
  grey: '#808080',
  silver: '#C0C0C0',
  navy: '#000080',
  teal: '#008080',
  maroon: '#800000',
  olive: '#808000',
  indigo: '#4B0082',
  violet: '#EE82EE',
  gold: '#FFD700',
  coral: '#FF7F50',
  tomato: '#FF6347',
  hotpink: '#FF69B4',
  skyblue: '#87CEEB',
  turquoise: '#40E0D0',
};

/** Splits on `separator` only at the top level (not inside parentheses). */
export function splitTopLevel(input: string, separator: ',' | ' '): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of input) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    const isSep = separator === ' ' ? /\s/.test(ch) : ch === separator;
    if (isSep && depth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = '';
    } else current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function hslToHex(h: number, s: number, l: number): string {
  s /= 100;
  l /= 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return `#${[f(0), f(8), f(4)]
    .map((v) =>
      Math.round(clamp(v, 0, 1) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
    .toUpperCase()}`;
}

function parseAlpha(token: string | undefined): number {
  if (token === undefined) return 1;
  const n = parseFloat(token);
  if (!Number.isFinite(n)) return 1;
  return roundAlpha(token.trim().endsWith('%') ? n / 100 : n);
}

function parseAngleValue(token: string): number | null {
  const m = /^(-?\d*\.?\d+)(deg|turn|rad|grad)?$/i.exec(token.trim());
  if (!m) return null;
  const n = parseFloat(m[1]);
  switch ((m[2] ?? 'deg').toLowerCase()) {
    case 'turn':
      return n * 360;
    case 'rad':
      return (n * 180) / Math.PI;
    case 'grad':
      return n * 0.9;
    default:
      return n;
  }
}

/** Parses one CSS colour. Returns null when it isn't a colour this parser understands. */
export function parseCssColour(input: string, resolve?: ColourResolver): ParsedColour | null {
  const text = input.trim().toLowerCase();
  if (text === 'transparent') return { hex: '#000000', alpha: 0, format: 'hex' };
  if (NAMED[text]) return { hex: NAMED[text], alpha: 1, format: 'hex' };
  if (text.startsWith('#')) {
    const hex = parseHex(text);
    return hex ? { hex: hex.hex, alpha: hex.alpha, format: 'hex' } : null;
  }
  const fn = /^(rgba?|hsla?|oklch)\((.*)\)$/.exec(text);
  if (fn) {
    const [, name, body] = fn;
    const legacy = body.includes(',');
    const [main, slashAlpha] = body.split('/');
    const parts = legacy ? body.split(',').map((p) => p.trim()) : main.trim().split(/\s+/);
    const alpha = parseAlpha(legacy ? parts[3] : slashAlpha);
    const num = (p: string, scale: number) =>
      p.endsWith('%') ? (parseFloat(p) / 100) * scale : parseFloat(p);
    if (name.startsWith('rgb')) {
      const [r, g, b] = parts.slice(0, 3).map((p) => Math.round(clamp(num(p, 255), 0, 255)));
      if ([r, g, b].some((v) => !Number.isFinite(v))) return null;
      const hex =
        `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`.toUpperCase();
      return { hex, alpha, format: legacy ? 'rgba' : 'rgb' };
    }
    if (name.startsWith('hsl')) {
      const h = parseAngleValue(parts[0]) ?? NaN;
      const [s, l] = parts.slice(1, 3).map((p) => parseFloat(p));
      if ([h, s, l].some((v) => !Number.isFinite(v))) return null;
      return {
        hex: hslToHex(((h % 360) + 360) % 360, s, l),
        alpha,
        format: legacy ? 'hsla' : 'hsl',
      };
    }
    const [l, c, h] = [num(parts[0], 1), num(parts[1], 0.4), parseAngleValue(parts[2]) ?? NaN];
    if ([l, c, h].some((v) => !Number.isFinite(v))) return null;
    return { hex: oklchToHex(l, c, h), alpha, format: 'oklch' };
  }
  const resolved = resolve?.(input.trim());
  return resolved ? { ...resolved, format: 'hex' } : null;
}

function parsePosition(tokens: string[]): Point | null {
  const value = (t: string, axis: 'x' | 'y') => {
    const kw: Record<string, number> = { left: 0, top: 0, center: 50, right: 100, bottom: 100 };
    if (t in kw) {
      if (
        (axis === 'x' && (t === 'top' || t === 'bottom')) ||
        (axis === 'y' && (t === 'left' || t === 'right'))
      ) {
        return null;
      }
      return kw[t];
    }
    return t.endsWith('%') ? parseFloat(t) : null;
  };
  if (tokens.length === 0) return null;
  let [a, b = 'center'] = tokens;
  // "top left" → swap so the horizontal value comes first.
  if (['top', 'bottom'].includes(a) || ['left', 'right'].includes(b)) [a, b] = [b, a];
  const x = value(a, 'x');
  const y = value(b, 'y');
  return x === null || y === null ? null : { x: clamp(x, 0, 100), y: clamp(y, 0, 100) };
}

const SIDE_ANGLES: Record<string, number> = {
  top: 0,
  'top right': 45,
  right: 90,
  'bottom right': 135,
  bottom: 180,
  'bottom left': 225,
  left: 270,
  'top left': 315,
};

function sideToAngle(words: string[]): number | null {
  const sorted = [...words].sort((a, b) =>
    ['top', 'bottom'].includes(a) ? -1 : ['top', 'bottom'].includes(b) ? 1 : 0,
  );
  return SIDE_ANGLES[sorted.join(' ')] ?? null;
}

/** Finds the first `*-gradient(...)` call and returns its name and inner text. */
function findGradient(input: string) {
  const m = /(repeating-)?(linear|radial|conic)-gradient\s*\(/i.exec(input);
  if (!m) return null;
  let depth = 1;
  let i = m.index + m[0].length;
  const start = i;
  for (; i < input.length && depth > 0; i++) {
    if (input[i] === '(') depth++;
    if (input[i] === ')') depth--;
  }
  if (depth !== 0) return null;
  return {
    repeating: !!m[1],
    style: m[2].toLowerCase() as GradientState['style'],
    inner: input.slice(start, i - 1),
    rest: input.slice(i).trim(),
  };
}

export function parseGradientCss(input: string, resolve?: ColourResolver): ParseResult {
  const warnings: string[] = [];
  const found = findGradient(input.replace(/\/\*[\s\S]*?\*\//g, ''));
  if (!found) return { ok: false, error: 'No linear-, radial- or conic-gradient() found.' };
  if (/gradient\s*\(/i.test(found.rest))
    warnings.push('Only the first of several layered gradients was imported.');

  const args = splitTopLevel(found.inner, ',');
  const defaults = createDefaultState();
  const raw: Partial<GradientState> & Record<string, unknown> = {
    style: found.style,
    ...DEFAULT_OPTIONS,
    angle: found.style === 'linear' ? 180 : 0,
    position: { x: 50, y: 50 },
  };
  raw.repeating = found.repeating;
  if (found.style === 'radial') raw.shape = 'ellipse';

  // First argument is configuration unless it parses as a colour stop.
  const firstColour = parseCssColour(splitTopLevel(args[0] ?? '', ' ')[0] ?? '', resolve);
  if (!firstColour && args.length > 0) {
    let words = splitTopLevel(args.shift()!.toLowerCase(), ' ');
    const inIndex = words.indexOf('in');
    if (inIndex >= 0) {
      const space = words[inIndex + 1];
      if (isOneOf(INTERPOLATIONS, space)) raw.interpolation = space;
      else warnings.push(`Blending "in ${space}" isn't supported; using sRGB.`);
      let consumed = 2;
      if (words[inIndex + 3] === 'hue') {
        if (words[inIndex + 2] === 'longer') raw.hue = 'longer';
        consumed = 4;
      }
      words = [...words.slice(0, inIndex), ...words.slice(inIndex + consumed)];
    }
    const atIndex = words.indexOf('at');
    if (atIndex >= 0) {
      const pos = parsePosition(words.slice(atIndex + 1));
      if (pos) raw.position = pos;
      else warnings.push('Only keyword and % positions are supported; using center.');
      words = words.slice(0, atIndex);
    }
    if (found.style === 'linear' && words.length) {
      const angle = words[0] === 'to' ? sideToAngle(words.slice(1)) : parseAngleValue(words[0]);
      if (angle === null) warnings.push(`Couldn't read the direction "${words.join(' ')}".`);
      else raw.angle = angle;
      if (words[0] === 'to' && words.length === 3)
        warnings.push('Corner directions are approximated as 45° angles.');
    }
    if (found.style === 'conic') {
      const fromIndex = words.indexOf('from');
      if (fromIndex >= 0) raw.angle = parseAngleValue(words[fromIndex + 1] ?? '') ?? 0;
    }
    if (found.style === 'radial') {
      for (const w of words) {
        if (w === 'circle' || w === 'ellipse') raw.shape = w;
        else if (isOneOf(RADIAL_SIZES, w)) raw.size = w;
        else if (w === 'contain') raw.size = 'closest-side';
        else if (w === 'cover') raw.size = 'farthest-corner';
        else
          warnings.push(
            `Explicit radial sizes like "${w}" aren't supported; using farthest-corner.`,
          );
      }
    }
  }

  // Colour stops (a stop may carry two positions: "red 10% 20%").
  const stops: { colour: string; alpha: number; position?: number }[] = [];
  let format: ColourFormat | null = null;
  for (const arg of args) {
    const [colourText, ...positions] = splitTopLevel(arg, ' ');
    const colour = parseCssColour(colourText, resolve);
    if (!colour) {
      if (/^-?\d*\.?\d+%$/.test(arg))
        warnings.push('Colour hints (bare percentages) were ignored.');
      else warnings.push(`Skipped "${arg}": not a colour this importer understands.`);
      continue;
    }
    format ??= colour.format;
    const pcts = positions.filter((p) => p.endsWith('%')).map(parseFloat);
    if (positions.length > pcts.length)
      warnings.push(`Only % stop positions are supported; ignored "${positions.join(' ')}".`);
    if (pcts.length === 0) stops.push({ colour: colour.hex, alpha: colour.alpha });
    for (const p of pcts.slice(0, 2))
      stops.push({ colour: colour.hex, alpha: colour.alpha, position: p });
  }
  if (stops.length < 2) return { ok: false, error: 'A gradient needs at least two colours.' };
  if (stops.length > MAX_STOPS) {
    warnings.push(`Only the first ${MAX_STOPS} stops were imported.`);
    stops.length = MAX_STOPS;
  }

  // CSS fix-up: missing first/last positions are 0%/100%; gaps are spread evenly;
  // a position smaller than an earlier one is raised to match it.
  if (stops[0].position === undefined) stops[0].position = 0;
  if (stops[stops.length - 1].position === undefined) stops[stops.length - 1].position = 100;
  let maxSoFar = -Infinity;
  for (const s of stops) {
    if (s.position !== undefined) {
      s.position = Math.max(s.position, maxSoFar);
      maxSoFar = s.position;
    }
  }
  for (let i = 1; i < stops.length; i++) {
    if (stops[i].position !== undefined) continue;
    let j = i;
    while (stops[j].position === undefined) j++;
    const from = stops[i - 1].position!;
    const to = stops[j].position!;
    for (let k = i; k < j; k++)
      stops[k].position = from + ((to - from) * (k - i + 1)) / (j - i + 1);
  }
  if (stops.some((s) => s.position! < 0 || s.position! > 100)) {
    warnings.push('Stop positions outside 0–100% were clamped.');
  }

  // A conic gradient that ends with its first colour came from our own "closed loop" output.
  if (found.style === 'conic' && stops.length > 2) {
    const first = stops[0];
    const last = stops[stops.length - 1];
    const even = evenPositions(stops.length);
    const isEven = stops.every((s, i) => Math.abs(s.position! - even[i]) < 0.5);
    if (isEven && first.colour === last.colour && first.alpha === last.alpha) stops.pop();
    if (isEven) {
      const spread = evenPositions(stops.length);
      stops.forEach((s, i) => (s.position = spread[i]));
    }
  }

  raw.format = format ?? 'hex';
  const state = sanitiseState({ ...defaults, ...raw, stops }, defaults);
  return { ok: true, state, warnings: [...new Set(warnings)] };
}
