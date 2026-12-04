import { clamp, mixHex, parseHex, roundAlpha, type ColourFormat } from './colour';

export type { ColourFormat } from './colour';

export const GRADIENT_STYLES = ['linear', 'radial', 'conic'] as const;
export type GradientStyle = (typeof GRADIENT_STYLES)[number];

export const COLOUR_FORMATS: readonly ColourFormat[] = [
  'hex',
  'rgba',
  'hsla',
  'rgb',
  'hsl',
  'oklch',
];

export const RADIAL_SHAPES = ['circle', 'ellipse'] as const;
export type RadialShape = (typeof RADIAL_SHAPES)[number];

export const RADIAL_SIZES = [
  'farthest-corner',
  'farthest-side',
  'closest-corner',
  'closest-side',
] as const;
export type RadialSize = (typeof RADIAL_SIZES)[number];

/** Colour space the browser blends in. 'srgb' is the CSS default (no `in …` clause). */
export const INTERPOLATIONS = ['srgb', 'oklab', 'oklch'] as const;
export type Interpolation = (typeof INTERPOLATIONS)[number];

export const HUE_METHODS = ['shorter', 'longer'] as const;
export type HueMethod = (typeof HUE_METHODS)[number];

export const DIRECTIONS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;
export type Direction = (typeof DIRECTIONS)[number];

export const MIN_STOPS = 2;
export const MAX_STOPS = 8;
export const STATE_VERSION = 2;

export interface ColourStop {
  /** Stable id for React keys and editing. Not persisted. */
  id: string;
  /** Opaque colour, always `#RRGGBB`. */
  colour: string;
  /** 0–1 */
  alpha: number;
  /** 0–100 (%) */
  position: number;
}

/** A point in percentages of the box (0–100 on each axis). */
export interface Point {
  x: number;
  y: number;
}

export interface GradientState {
  stops: ColourStop[];
  style: GradientStyle;
  format: ColourFormat;
  /** Linear angle / conic start angle, 0–359 degrees. */
  angle: number;
  /** Centre for radial and conic gradients. */
  position: Point;
  /** Use repeating-*-gradient(). */
  repeating: boolean;
  /** Radial only. */
  shape: RadialShape;
  /** Radial only. */
  size: RadialSize;
  interpolation: Interpolation;
  /** Only used with oklch: go the long way round the colour wheel. */
  hue: HueMethod;
}

/** Options that are simple values set directly from the UI. */
export type GradientOptions = Pick<
  GradientState,
  'repeating' | 'shape' | 'size' | 'interpolation' | 'hue'
>;

export const DEFAULT_OPTIONS: GradientOptions = {
  repeating: false,
  shape: 'circle',
  size: 'farthest-corner',
  interpolation: 'srgb',
  hue: 'shorter',
};

/** The eight compass presets set both the angle and the centre point. */
export const DIRECTION_PRESETS: Record<Direction, { angle: number; position: Point }> = {
  N: { angle: 0, position: { x: 50, y: 0 } },
  NE: { angle: 45, position: { x: 100, y: 0 } },
  E: { angle: 90, position: { x: 100, y: 50 } },
  SE: { angle: 135, position: { x: 100, y: 100 } },
  S: { angle: 180, position: { x: 50, y: 100 } },
  SW: { angle: 225, position: { x: 0, y: 100 } },
  W: { angle: 270, position: { x: 0, y: 50 } },
  NW: { angle: 315, position: { x: 0, y: 0 } },
};

let idCounter = 0;
export function createStopId(): string {
  idCounter += 1;
  return `stop-${idCounter}`;
}

export function createStop(colour: string, position: number, alpha = 1): ColourStop {
  const parsed = parseHex(colour);
  return {
    id: createStopId(),
    colour: parsed?.hex ?? '#000000',
    alpha: roundAlpha(alpha),
    position: clamp(position, 0, 100),
  };
}

export function createDefaultState(): GradientState {
  return {
    stops: [createStop('#6366F1', 0), createStop('#06B6D4', 100)],
    style: 'linear',
    format: 'hex',
    angle: DIRECTION_PRESETS.SE.angle,
    position: { ...DIRECTION_PRESETS.SE.position },
    ...DEFAULT_OPTIONS,
  };
}

export function normaliseAngle(angle: number): number {
  return ((Math.round(angle) % 360) + 360) % 360;
}

export function isOneOf<T extends string>(options: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (options as readonly string[]).includes(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** Positions evenly spread from 0 to 100 for `count` stops. */
export function evenPositions(count: number): number[] {
  if (count <= 1) return [0];
  return Array.from({ length: count }, (_, i) => (i * 100) / (count - 1));
}

export function hasEvenPositions(stops: readonly Pick<ColourStop, 'position'>[]): boolean {
  const expected = evenPositions(stops.length);
  return stops.every((stop, i) => Math.abs(stop.position - expected[i]) < 0.5);
}

export function sortStops(stops: readonly ColourStop[]): ColourStop[] {
  return [...stops].sort((a, b) => a.position - b.position);
}

/** Which compass preset (if any) the current angle and centre match. */
export function directionFromState(
  state: Pick<GradientState, 'angle' | 'position'>,
): Direction | null {
  return (
    DIRECTIONS.find((d) => {
      const preset = DIRECTION_PRESETS[d];
      return (
        preset.angle === state.angle &&
        preset.position.x === state.position.x &&
        preset.position.y === state.position.y
      );
    }) ?? null
  );
}

function sanitiseStops(raw: unknown, fallback: ColourStop[]): ColourStop[] {
  if (!Array.isArray(raw)) return fallback;
  const valid = raw.flatMap((item): ColourStop[] => {
    if (!isRecord(item) || typeof item.colour !== 'string') return [];
    const parsed = parseHex(item.colour);
    if (!parsed) return [];
    return [
      {
        id: typeof item.id === 'string' && item.id ? item.id : createStopId(),
        colour: parsed.hex,
        alpha: roundAlpha(finiteOr(item.alpha, parsed.alpha)),
        position: clamp(finiteOr(item.position, NaN), 0, 100),
      },
    ];
  });
  if (valid.length < MIN_STOPS) return fallback;
  const capped = valid.slice(0, MAX_STOPS);
  // Stops without a usable position get spread evenly.
  if (capped.some((s) => Number.isNaN(s.position))) {
    const even = evenPositions(capped.length);
    capped.forEach((s, i) => (s.position = even[i]));
  }
  return sortStops(capped);
}

/**
 * Turns any value (parsed JSON, URL data, etc.) into a valid state.
 * Every field that is missing or invalid falls back to `fallback`.
 */
export function sanitiseState(
  raw: unknown,
  fallback: GradientState = createDefaultState(),
): GradientState {
  if (!isRecord(raw)) return fallback;
  const position = isRecord(raw.position) ? raw.position : {};
  return {
    stops: sanitiseStops(raw.stops, fallback.stops),
    style: isOneOf(GRADIENT_STYLES, raw.style) ? raw.style : fallback.style,
    format: isOneOf(COLOUR_FORMATS, raw.format) ? raw.format : fallback.format,
    angle: normaliseAngle(finiteOr(raw.angle, fallback.angle)),
    position: {
      x: clamp(finiteOr(position.x, fallback.position.x), 0, 100),
      y: clamp(finiteOr(position.y, fallback.position.y), 0, 100),
    },
    repeating: typeof raw.repeating === 'boolean' ? raw.repeating : fallback.repeating,
    shape: isOneOf(RADIAL_SHAPES, raw.shape) ? raw.shape : fallback.shape,
    size: isOneOf(RADIAL_SIZES, raw.size) ? raw.size : fallback.size,
    interpolation: isOneOf(INTERPOLATIONS, raw.interpolation)
      ? raw.interpolation
      : fallback.interpolation,
    hue: isOneOf(HUE_METHODS, raw.hue) ? raw.hue : fallback.hue,
  };
}

/** Converts the original two-colour shape `{ colour1, colour2, style, format, direction }`. */
export function migrateV1(
  raw: Record<string, unknown>,
  fallback = createDefaultState(),
): GradientState {
  const direction = isOneOf(DIRECTIONS, raw.direction) ? raw.direction : null;
  const preset = direction ? DIRECTION_PRESETS[direction] : null;
  const first = typeof raw.colour1 === 'string' ? parseHex(raw.colour1) : null;
  const last = typeof raw.colour2 === 'string' ? parseHex(raw.colour2) : null;
  return sanitiseState(
    {
      stops: [
        { colour: first?.hex ?? fallback.stops[0].colour, position: 0 },
        { colour: last?.hex ?? fallback.stops[fallback.stops.length - 1].colour, position: 100 },
      ],
      style: raw.style,
      format: raw.format,
      angle: preset?.angle,
      position: preset?.position,
    },
    fallback,
  );
}

export interface SerialisedState extends GradientOptions {
  version: typeof STATE_VERSION;
  stops: { colour: string; alpha: number; position: number }[];
  style: GradientStyle;
  format: ColourFormat;
  angle: number;
  position: Point;
}

export function serialiseState(state: GradientState): SerialisedState {
  return {
    version: STATE_VERSION,
    stops: state.stops.map(({ colour, alpha, position }) => ({ colour, alpha, position })),
    style: state.style,
    format: state.format,
    angle: state.angle,
    position: { ...state.position },
    repeating: state.repeating,
    shape: state.shape,
    size: state.size,
    interpolation: state.interpolation,
    hue: state.hue,
  };
}

/** Reads any saved shape (current or v1). Returns null when it isn't recognisable. */
export function deserialiseState(raw: unknown): GradientState | null {
  if (!isRecord(raw)) return null;
  if ('stops' in raw) return sanitiseState(raw);
  if ('colour1' in raw || 'colour2' in raw) return migrateV1(raw);
  return null;
}

/** The colour (sRGB-mixed) and alpha the gradient has at `position`, used when adding a stop. */
export function colourAt(
  stops: readonly ColourStop[],
  position: number,
): { colour: string; alpha: number } {
  const sorted = sortStops(stops);
  if (position <= sorted[0].position) return { colour: sorted[0].colour, alpha: sorted[0].alpha };
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (position <= b.position) {
      const span = b.position - a.position;
      const t = span === 0 ? 0 : (position - a.position) / span;
      return {
        colour: mixHex(a.colour, b.colour, t),
        alpha: roundAlpha(a.alpha + (b.alpha - a.alpha) * t),
      };
    }
  }
  const last = sorted[sorted.length - 1];
  return { colour: last.colour, alpha: last.alpha };
}

/** Middle of the widest gap between stops: a sensible place for a new stop. */
export function largestGapMidpoint(stops: readonly ColourStop[]): number {
  const sorted = sortStops(stops);
  let best = { gap: -1, mid: 50 };
  for (let i = 0; i < sorted.length - 1; i++) {
    const gap = sorted[i + 1].position - sorted[i].position;
    if (gap > best.gap) best = { gap, mid: sorted[i].position + gap / 2 };
  }
  return Math.round(best.mid);
}
