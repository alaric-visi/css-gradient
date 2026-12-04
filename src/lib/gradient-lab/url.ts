import { clamp, parseHex, toHexWithAlpha } from './colour';
import {
  DEFAULT_OPTIONS,
  DIRECTION_PRESETS,
  DIRECTIONS,
  evenPositions,
  hasEvenPositions,
  isOneOf,
  sanitiseState,
  sortStops,
  type GradientState,
} from './model';
import { formatNumber } from './css';

/**
 * URL format (all optional):
 *   ?stops=6366F1,06B6D4          evenly spaced stops (8-digit hex carries alpha)
 *   ?stops=6366F1-0,06B6D480-70   explicit positions in %
 *   &style=linear|radial|conic &format=hex|rgba|hsla|rgb|hsl|oklch &angle=135 &at=100,100
 *   Only written when not the default:
 *   &rep=1 &shape=ellipse &size=closest-side &in=oklab|oklch &hue=longer
 *
 * The original format (?c1=…&c2=…&dir=SE&style=…&format=…) is still read.
 */
export function stateToSearchParams(state: GradientState): URLSearchParams {
  const stops = sortStops(state.stops);
  const even = hasEvenPositions(stops);
  const stopTokens = stops.map((s) => {
    const hex = toHexWithAlpha(s.colour, s.alpha).slice(1);
    return even ? hex : `${hex}-${formatNumber(s.position)}`;
  });
  const params = new URLSearchParams({
    stops: stopTokens.join(','),
    style: state.style,
    format: state.format,
    angle: String(state.angle),
    at: `${formatNumber(state.position.x)},${formatNumber(state.position.y)}`,
  });
  if (state.repeating !== DEFAULT_OPTIONS.repeating) params.set('rep', '1');
  if (state.shape !== DEFAULT_OPTIONS.shape) params.set('shape', state.shape);
  if (state.size !== DEFAULT_OPTIONS.size) params.set('size', state.size);
  if (state.interpolation !== DEFAULT_OPTIONS.interpolation) params.set('in', state.interpolation);
  if (state.hue !== DEFAULT_OPTIONS.hue) params.set('hue', state.hue);
  return params;
}

/** Query string for the address bar; commas are left readable (they are valid in a query). */
export function stateToQueryString(state: GradientState): string {
  return stateToSearchParams(state).toString().replace(/%2C/gi, ',');
}

function parseStopsParam(value: string) {
  const tokens = value.split(',').filter(Boolean);
  const parsed = tokens.map((token) => {
    const [hexPart, posPart] = token.split('-');
    const hex = parseHex(hexPart ?? '');
    const position = posPart === undefined ? undefined : Number(posPart);
    if (!hex || (position !== undefined && !Number.isFinite(position))) return null;
    return { colour: hex.hex, alpha: hex.alpha, position };
  });
  if (parsed.some((p) => p === null)) return null;
  const even = evenPositions(parsed.length);
  return parsed.map((p, i) => ({ ...p!, position: clamp(p!.position ?? even[i], 0, 100) }));
}

/** Returns null when the URL holds no gradient parameters at all. */
export function stateFromSearchParams(
  params: URLSearchParams,
  base: GradientState,
): GradientState | null {
  const raw: Record<string, unknown> = {
    stops: base.stops,
    style: params.get('style') ?? undefined,
    format: params.get('format') ?? undefined,
  };
  let recognised = raw.style !== undefined || raw.format !== undefined;

  const stopsParam = params.get('stops');
  if (stopsParam !== null) {
    recognised = true;
    const stops = parseStopsParam(stopsParam);
    if (stops) raw.stops = stops;
  } else {
    // Legacy c1/c2 replace the first and last colours.
    const c1 = parseHex(params.get('c1') ?? '');
    const c2 = parseHex(params.get('c2') ?? '');
    if (c1 || c2) {
      recognised = true;
      const first = base.stops[0];
      const last = base.stops[base.stops.length - 1];
      raw.stops = [
        { colour: c1?.hex ?? first.colour, alpha: first.alpha, position: 0 },
        { colour: c2?.hex ?? last.colour, alpha: last.alpha, position: 100 },
      ];
    }
  }

  const angle = params.get('angle');
  if (angle !== null) {
    recognised = true;
    raw.angle = Number(angle);
  }

  const at = params.get('at');
  if (at !== null) {
    recognised = true;
    const [x, y] = at.split(',').map(Number);
    raw.position = { x, y };
  }

  // Options: a missing param means "default", but only when the link is otherwise recognised.
  const optionParams: [string, string][] = [
    ['shape', 'shape'],
    ['size', 'size'],
    ['in', 'interpolation'],
    ['hue', 'hue'],
  ];
  for (const [param, field] of optionParams) {
    const value = params.get(param);
    if (value !== null) {
      recognised = true;
      raw[field] = value;
    }
  }
  const rep = params.get('rep');
  if (rep !== null) {
    recognised = true;
    raw.repeating = rep === '1' || rep === 'true';
  }

  const dir = params.get('dir');
  if (isOneOf(DIRECTIONS, dir)) {
    recognised = true;
    raw.angle ??= DIRECTION_PRESETS[dir].angle;
    raw.position ??= DIRECTION_PRESETS[dir].position;
  }

  if (!recognised) return null;
  // A shared link describes the whole gradient: options it leaves out are defaults,
  // not whatever this browser happened to have saved.
  if (stopsParam !== null) {
    for (const [key, value] of Object.entries(DEFAULT_OPTIONS)) raw[key] ??= value;
  }
  return sanitiseState(raw, base);
}
