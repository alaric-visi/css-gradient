/**
 * Renders gradients outside CSS (canvas for PNG, SVG markup, colour sampling for the
 * contrast checker) and reproduces what the browser draws: CSS stop fix-up, the
 * closed conic loop, repeating gradients, radial sizing and OKLab/OKLCH blending.
 */
import { hexToRgb } from './colour';
import { contrastRatio, relativeLuminance } from './contrast';
import { evenPositions, hasEvenPositions, sortStops, type GradientState } from './model';
import { mixInSpace, type ColourWithAlpha } from './oklab';

export interface ResolvedStop extends ColourWithAlpha {
  /** Position along the gradient ray in % (may be outside 0–100 for repeating/radial). */
  position: number;
}

/** Samples inserted between stops so non-sRGB blending survives in sRGB-only renderers. */
const DENSIFY_STEPS = 12;

function baseStops(state: GradientState): ResolvedStop[] {
  const sorted = sortStops(state.stops).map((s) => ({
    colour: s.colour,
    alpha: s.alpha,
    position: s.position,
  }));
  // Matches css.ts: evenly spaced conic stops get the first colour repeated at the end.
  if (state.style === 'conic' && hasEvenPositions(sorted)) {
    const withLoop = [...sorted, { ...sorted[0] }];
    const even = evenPositions(withLoop.length);
    return withLoop.map((s, i) => ({ ...s, position: even[i] }));
  }
  return sorted;
}

function repeatStops(stops: ResolvedStop[], from: number, to: number): ResolvedStop[] {
  const first = stops[0].position;
  const period = stops[stops.length - 1].position - first;
  if (period <= 0) return stops;
  const out: ResolvedStop[] = [];
  const kStart = Math.floor((from - first) / period) - 1;
  const kEnd = Math.ceil((to - first) / period) + 1;
  for (let k = kStart; k <= kEnd; k++) {
    for (const s of stops) out.push({ ...s, position: s.position + k * period });
  }
  return out;
}

function densify(stops: ResolvedStop[], state: GradientState): ResolvedStop[] {
  if (state.interpolation === 'srgb') return stops;
  const out: ResolvedStop[] = [stops[0]];
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (b.position > a.position) {
      for (let k = 1; k < DENSIFY_STEPS; k++) {
        const t = k / DENSIFY_STEPS;
        const mixed = mixInSpace(a, b, t, state.interpolation, state.hue);
        out.push({ ...mixed, position: a.position + (b.position - a.position) * t });
      }
    }
    out.push(b);
  }
  return out;
}

/**
 * Linear sRGB-space interpolation between resolved stops at `position`.
 * Where several stops share a position (a hard edge), the later one wins, as in CSS.
 */
export function colourAtResolved(stops: ResolvedStop[], position: number): ColourWithAlpha {
  let i = stops.length - 1;
  while (i > 0 && stops[i].position > position) i--;
  if (stops[i].position > position || i === stops.length - 1) return stops[i];
  const a = stops[i];
  const b = stops[i + 1];
  const span = b.position - a.position;
  return span <= 0 ? b : mixInSpace(a, b, (position - a.position) / span, 'srgb');
}

/** Keeps only stops within [from, to], adding exact colours at both ends. */
function clip(stops: ResolvedStop[], from: number, to: number): ResolvedStop[] {
  const inside = stops.filter((s) => s.position > from && s.position < to);
  return [
    { ...colourAtResolved(stops, from), position: from },
    ...inside,
    { ...colourAtResolved(stops, to), position: to },
  ];
}

/** Stops ready to draw over the range [from, to] (in % of the gradient ray). */
export function resolveStops(state: GradientState, from = 0, to = 100): ResolvedStop[] {
  let stops = baseStops(state);
  if (state.repeating) stops = repeatStops(stops, from, to);
  return clip(densify(stops, state), from, to);
}

// ---------- Geometry (CSS Images Level 3/4) ----------

export function linearLine(angle: number, width: number, height: number) {
  const rad = (angle * Math.PI) / 180;
  const dx = Math.sin(rad);
  const dy = -Math.cos(rad);
  const half = (Math.abs(width * dx) + Math.abs(height * dy)) / 2;
  return {
    x1: width / 2 - dx * half,
    y1: height / 2 - dy * half,
    x2: width / 2 + dx * half,
    y2: height / 2 + dy * half,
  };
}

export function radialGeometry(state: GradientState, width: number, height: number) {
  const cx = (state.position.x / 100) * width;
  const cy = (state.position.y / 100) * height;
  const sides = [cx, width - cx, cy, height - cy];
  const corners = [
    [0, 0],
    [width, 0],
    [0, height],
    [width, height],
  ].map(([x, y]) => Math.hypot(x - cx, y - cy));
  let rx: number;
  let ry: number;
  if (state.shape === 'circle') {
    const r = {
      'closest-side': Math.min(...sides),
      'farthest-side': Math.max(...sides),
      'closest-corner': Math.min(...corners),
      'farthest-corner': Math.max(...corners),
    }[state.size];
    rx = ry = r;
  } else {
    const near = state.size.startsWith('closest');
    const pick = near ? Math.min : Math.max;
    rx = pick(cx, width - cx);
    ry = pick(cy, height - cy);
    // Corner sizes keep the side size's aspect ratio and pass through the corner.
    if (state.size.endsWith('corner')) {
      rx *= Math.SQRT2;
      ry *= Math.SQRT2;
    }
  }
  // How far (in units of the ending shape) the farthest corner is: the range we need to paint.
  const reach =
    rx > 0 && ry > 0
      ? Math.max(
          ...[
            [0, 0],
            [width, 0],
            [0, height],
            [width, height],
          ].map(([x, y]) => Math.hypot((x - cx) / rx, (y - cy) / ry)),
        )
      : 1;
  return { cx, cy, rx, ry, reach: Math.max(1, reach) };
}

// ---------- Canvas ----------

function cssColour(s: ColourWithAlpha) {
  const rgb = hexToRgb(s.colour) ?? { r: 0, g: 0, b: 0 };
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${s.alpha})`;
}

function addStops(g: CanvasGradient, stops: ResolvedStop[], from: number, to: number) {
  for (const s of stops)
    g.addColorStop(Math.min(1, Math.max(0, (s.position - from) / (to - from))), cssColour(s));
}

/** Paints the gradient onto a canvas exactly the size of `width` × `height`. */
export function paintGradient(
  ctx: CanvasRenderingContext2D,
  state: GradientState,
  width: number,
  height: number,
) {
  ctx.clearRect(0, 0, width, height);
  if (state.style === 'linear') {
    const { x1, y1, x2, y2 } = linearLine(state.angle, width, height);
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    addStops(g, resolveStops(state), 0, 100);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  } else if (state.style === 'conic') {
    const cx = (state.position.x / 100) * width;
    const cy = (state.position.y / 100) * height;
    // Canvas angles start at 3 o'clock; CSS conic angles start at 12 o'clock.
    const g = ctx.createConicGradient(((state.angle - 90) * Math.PI) / 180, cx, cy);
    addStops(g, resolveStops(state), 0, 100);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  } else {
    const { cx, cy, rx, ry, reach } = radialGeometry(state, width, height);
    const to = reach * 100;
    const stops = resolveStops(state, 0, to);
    if (rx <= 0 || ry <= 0) {
      ctx.fillStyle = cssColour(stops[stops.length - 1]);
      ctx.fillRect(0, 0, width, height);
      return;
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * reach);
    addStops(g, stops, 0, to);
    ctx.fillStyle = g;
    const k = rx / ry;
    ctx.fillRect(-cx, -cy * k, width, height * k);
    ctx.restore();
  }
}

// ---------- SVG ----------

const fmt = (n: number) => String(Math.round(n * 100) / 100);

/** SVG markup for linear and radial gradients. Returns null for conic (SVG has no conic gradient). */
export function gradientToSvg(state: GradientState, width: number, height: number): string | null {
  if (state.style === 'conic') return null;
  let def: string;
  const stopTags = (stops: ResolvedStop[], from: number, to: number) =>
    stops
      .map((s) => {
        const offset = Math.min(1, Math.max(0, (s.position - from) / (to - from)));
        const opacity = s.alpha < 1 ? ` stop-opacity="${s.alpha}"` : '';
        return `    <stop offset="${fmt(offset * 100)}%" stop-color="${s.colour}"${opacity}/>`;
      })
      .join('\n');

  if (state.style === 'linear') {
    const { x1, y1, x2, y2 } = linearLine(state.angle, width, height);
    def = `  <linearGradient id="g" gradientUnits="userSpaceOnUse" x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}">\n${stopTags(resolveStops(state), 0, 100)}\n  </linearGradient>`;
  } else {
    const { cx, cy, rx, ry, reach } = radialGeometry(state, width, height);
    const to = reach * 100;
    const transform =
      rx > 0 && Math.abs(ry / rx - 1) > 1e-6
        ? ` gradientTransform="translate(${fmt(cx)} ${fmt(cy)}) scale(1 ${fmt(ry / rx)}) translate(${fmt(-cx)} ${fmt(-cy)})"`
        : '';
    def = `  <radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(Math.max(rx, 0.01) * reach)}"${transform}>\n${stopTags(resolveStops(state, 0, to), 0, to)}\n  </radialGradient>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<defs>
${def}
</defs>
<rect width="100%" height="100%" fill="url(#g)"/>
</svg>
`;
}

// ---------- Sampling & contrast ----------

/** Evenly spaced colours along the gradient (0–100%), blended as the browser would. */
export function sampleGradient(state: GradientState, count = 41): ColourWithAlpha[] {
  const stops = resolveStops(state);
  return Array.from({ length: count }, (_, i) => colourAtResolved(stops, (i / (count - 1)) * 100));
}

/** Composites a colour with alpha over an opaque backdrop. */
export function compositeOver(top: ColourWithAlpha, backdrop: string): string {
  return mixInSpace(
    { colour: backdrop, alpha: 1 },
    { colour: top.colour, alpha: 1 },
    top.alpha,
    'srgb',
  ).colour;
}

/** A single solid colour that approximates the gradient (for `background-color` fallbacks). */
export function averageColour(state: GradientState): string {
  const samples = sampleGradient(state, 21).map((s) => hexToRgb(compositeOver(s, '#FFFFFF'))!);
  const avg = (k: 'r' | 'g' | 'b') =>
    Math.round(samples.reduce((sum, c) => sum + c[k], 0) / samples.length);
  return `#${[avg('r'), avg('g'), avg('b')]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

export type ContrastGrade = 'AAA' | 'AA' | 'AA Large' | 'Fail';

export function gradeContrast(ratio: number): ContrastGrade {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'AA Large';
  return 'Fail';
}

/**
 * The lowest contrast `textColour` has anywhere on the gradient (transparent parts are
 * composited over `backdrop`), and where along the gradient that happens.
 */
export function worstContrast(state: GradientState, textColour: string, backdrop = '#FFFFFF') {
  const text = relativeLuminance(textColour);
  const samples = sampleGradient(state);
  let worst = { ratio: Infinity, position: 0, colour: samples[0].colour };
  samples.forEach((s, i) => {
    const colour = compositeOver(s, backdrop);
    const ratio = contrastRatio(text, relativeLuminance(colour));
    if (ratio < worst.ratio) worst = { ratio, position: (i / (samples.length - 1)) * 100, colour };
  });
  return {
    ...worst,
    ratio: Math.round(worst.ratio * 100) / 100,
    grade: gradeContrast(worst.ratio),
  };
}
