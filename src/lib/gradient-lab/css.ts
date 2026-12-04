import { formatColour, type ColourFormat } from './colour';
import { hasEvenPositions, sortStops, type GradientState, type Point } from './model';

const X_KEYWORDS: Record<number, string> = { 0: 'left', 50: 'center', 100: 'right' };
const Y_KEYWORDS: Record<number, string> = { 0: 'top', 50: 'center', 100: 'bottom' };

export function formatNumber(n: number): string {
  return String(Math.round(n * 10) / 10);
}

/** `right bottom`, `25% 40%`, etc. Uses keywords where they exist for readable output. */
export function positionToCss({ x, y }: Point): string {
  return `${X_KEYWORDS[x] ?? `${formatNumber(x)}%`} ${Y_KEYWORDS[y] ?? `${formatNumber(y)}%`}`;
}

/** `in oklch longer hue`, `in oklab`, or '' for the sRGB default. */
export function interpolationClause(state: Pick<GradientState, 'interpolation' | 'hue'>): string {
  if (state.interpolation === 'srgb') return '';
  const hue = state.interpolation === 'oklch' && state.hue === 'longer' ? ' longer hue' : '';
  return `in ${state.interpolation}${hue}`;
}

interface StopListOptions {
  format?: ColourFormat;
  /** Always write positions (used by the stop editor's track). */
  explicitPositions?: boolean;
  /** Repeat the first colour at the end of evenly spaced conic gradients. */
  closeConicLoop?: boolean;
}

export function colourStopList(state: GradientState, options: StopListOptions = {}): string {
  const format = options.format ?? state.format;
  const stops = sortStops(state.stops);
  const even = !options.explicitPositions && hasEvenPositions(stops);
  const parts = stops.map((stop) => {
    const colour = formatColour(stop.colour, stop.alpha, format);
    return even ? colour : `${colour} ${formatNumber(stop.position)}%`;
  });
  const close = options.closeConicLoop ?? true;
  // With evenly spaced stops, close the conic loop so there is no hard seam.
  if (close && state.style === 'conic' && even && parts.length > 0) {
    parts.push(formatColour(stops[0].colour, stops[0].alpha, format));
  }
  return parts.join(', ');
}

/** True when the output uses syntax older browsers ignore, so a fallback line is added. */
export function needsFallback(state: GradientState): boolean {
  return state.interpolation !== 'srgb' || state.format === 'oklch';
}

interface GenerateOptions {
  /** Drop modern-only syntax: no `in …` clause, and oklch colours become hex. */
  legacy?: boolean;
}

export function generateGradientCSS(state: GradientState, options: GenerateOptions = {}): string {
  const legacy = options.legacy ?? false;
  const stops = colourStopList(state, {
    format: legacy && state.format === 'oklch' ? 'hex' : state.format,
  });
  const interp = legacy ? '' : interpolationClause(state);
  const at = positionToCss(state.position);
  const prefix = state.repeating ? 'repeating-' : '';
  const join = (...parts: string[]) => parts.filter(Boolean).join(' ');

  switch (state.style) {
    case 'radial': {
      const size = state.size === 'farthest-corner' ? '' : state.size;
      return `${prefix}radial-gradient(${join(interp, state.shape, size, `at ${at}`)}, ${stops})`;
    }
    case 'conic':
      return `${prefix}conic-gradient(${join(interp, `from ${state.angle}deg at ${at}`)}, ${stops})`;
    default:
      return `${prefix}linear-gradient(${join(interp, `${state.angle}deg`)}, ${stops})`;
  }
}

/** The CSS declaration(s) to copy. Adds a plain fallback first when modern syntax is used. */
export function generateFullCSS(state: GradientState): string {
  const modern = `background: ${generateGradientCSS(state)};`;
  if (!needsFallback(state)) return modern;
  return `background: ${generateGradientCSS(state, { legacy: true })};\n${modern}`;
}

/** The gradient's colours laid out left-to-right (for the stop bar and the header strip). */
export function spectrumCSS(state: GradientState): string {
  const interp = interpolationClause(state);
  return `linear-gradient(${[interp, '90deg'].filter(Boolean).join(' ')}, ${colourStopList(state, {
    explicitPositions: true,
    closeConicLoop: false,
  })})`;
}
