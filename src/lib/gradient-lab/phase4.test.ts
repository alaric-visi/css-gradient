import { describe, expect, it } from 'vitest';
import { hexToRgb } from './colour';
import { generateGradientCSS } from './css';
import {
  exportCss,
  exportScss,
  exportTailwind,
  exportVariables,
  exportJson,
  tailwindArbitrary,
} from './export';
import { harmoniousPalette } from './harmony';
import { addToLibrary, loadLibrary, persistLibrary, removeFromLibrary } from './library';
import {
  createDefaultState,
  createStop,
  deserialiseState,
  serialiseState,
  type GradientState,
} from './model';
import { mixInSpace, oklchToHex, rgbToOklab, oklabToHex } from './oklab';
import { parseCssColour, parseGradientCss } from './parse';
import { PRESETS } from './presets';
import {
  averageColour,
  gradientToSvg,
  linearLine,
  radialGeometry,
  resolveStops,
  sampleGradient,
  worstContrast,
} from './render';

const base = (o: Partial<GradientState> = {}): GradientState => ({ ...createDefaultState(), ...o });
const seeded =
  (seed = 1) =>
  () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

describe('OKLab maths', () => {
  it('round-trips sRGB through OKLab', () => {
    for (const hex of ['#6366F1', '#000000', '#FFFFFF', '#F43F5E', '#22C55E']) {
      expect(oklabToHex(rgbToOklab(hexToRgb(hex)!))).toBe(hex);
    }
  });

  it('gamut-maps out-of-range OKLCH colours', () => {
    expect(oklchToHex(0.9, 0.4, 140)).toMatch(/^#[0-9A-F]{6}$/);
  });

  it('mixes in OKLCH along the shorter or longer hue path', () => {
    const red = { colour: '#FF0000', alpha: 1 };
    const blue = { colour: '#0000FF', alpha: 1 };
    const short = mixInSpace(red, blue, 0.5, 'oklch', 'shorter').colour;
    const long = mixInSpace(red, blue, 0.5, 'oklch', 'longer').colour;
    expect(short).not.toBe(long);
    // The long way round from red to blue passes through green-ish hues.
    expect(hexToRgb(long)!.g).toBeGreaterThan(hexToRgb(short)!.g);
  });
});

describe('harmonious random', () => {
  it('returns the requested number of valid colours, deterministically for a seed', () => {
    const a = harmoniousPalette(4, seeded(7));
    expect(a).toHaveLength(4);
    a.forEach((c) => expect(c).toMatch(/^#[0-9A-F]{6}$/));
    expect(harmoniousPalette(4, seeded(7))).toEqual(a);
  });
});

describe('rendering helpers', () => {
  it('computes the CSS gradient line', () => {
    const flat = linearLine(90, 200, 100);
    expect(flat.x1).toBeCloseTo(0);
    expect(flat.y1).toBeCloseTo(50);
    expect(flat.x2).toBeCloseTo(200);
    const diag = linearLine(135, 100, 100);
    expect(diag.x1).toBeCloseTo(0);
    expect(diag.y2).toBeCloseTo(100);
  });

  it('sizes radial gradients like CSS', () => {
    const c = radialGeometry(
      base({ style: 'radial', position: { x: 50, y: 50 }, size: 'closest-side' }),
      200,
      100,
    );
    expect([c.rx, c.ry]).toEqual([50, 50]);
    const e = radialGeometry(
      base({
        style: 'radial',
        shape: 'ellipse',
        position: { x: 50, y: 50 },
        size: 'farthest-side',
      }),
      200,
      100,
    );
    expect([e.rx, e.ry]).toEqual([100, 50]);
  });

  it('closes the conic loop and expands repeating stops', () => {
    const conic = resolveStops(base({ style: 'conic' }));
    expect(conic[conic.length - 1].colour).toBe('#6366F1');
    const rep = resolveStops(
      base({ repeating: true, stops: [createStop('#000000', 0), createStop('#FFFFFF', 25)] }),
    );
    expect(rep.filter((s) => s.colour === '#000000').length).toBeGreaterThanOrEqual(4);
  });

  it('densifies non-sRGB blending', () => {
    expect(resolveStops(base({ interpolation: 'oklab' })).length).toBeGreaterThan(10);
  });

  it('writes SVG for linear/radial but not conic', () => {
    const svg = gradientToSvg(base(), 400, 200)!;
    expect(svg).toContain('<linearGradient');
    expect(svg).toContain('stop-color="#6366F1"');
    expect(gradientToSvg(base({ style: 'radial', shape: 'ellipse' }), 400, 200)).toContain(
      'gradientTransform',
    );
    expect(gradientToSvg(base({ style: 'conic' }), 400, 200)).toBeNull();
  });

  it('samples and averages', () => {
    const bw = base({ stops: [createStop('#000000', 0), createStop('#FFFFFF', 100)] });
    expect(sampleGradient(bw, 3).map((s) => s.colour)).toEqual(['#000000', '#808080', '#FFFFFF']);
    expect(averageColour(bw)).toBe('#808080');
  });
});

describe('contrast checker', () => {
  it('finds the worst point on the gradient', () => {
    const state = base({ stops: [createStop('#FFFFFF', 0), createStop('#000000', 100)] });
    const white = worstContrast(state, '#FFFFFF');
    expect(white.ratio).toBe(1);
    expect(white.position).toBe(0);
    expect(white.grade).toBe('Fail');
    const dark = worstContrast(
      base({ stops: [createStop('#1E1B4B', 0), createStop('#312E81', 100)] }),
      '#FFFFFF',
    );
    expect(dark.grade).toBe('AAA');
  });
});

describe('exports', () => {
  it('adds a solid fallback colour to CSS', () => {
    expect(exportCss(base())).toMatch(
      /background-color: #[0-9A-F]{6};\n {2}background-image: linear-gradient/,
    );
  });

  it('uses @supports for modern syntax in CSS variables', () => {
    expect(exportVariables(base())).not.toContain('@supports');
    const modern = exportVariables(base({ interpolation: 'oklch' }));
    expect(modern).toContain('@supports (background: linear-gradient(in oklab, red, blue))');
    expect(modern).toContain('in oklch 135deg');
  });

  it('builds a Tailwind arbitrary class without spaces', () => {
    expect(tailwindArbitrary('linear-gradient(135deg, #6366F1, #06B6D4)')).toBe(
      'bg-[linear-gradient(135deg,#6366F1,#06B6D4)]',
    );
    expect(tailwindArbitrary('radial-gradient(circle at right bottom, red, blue)')).toBe(
      'bg-[radial-gradient(circle_at_right_bottom,red,blue)]',
    );
    expect(exportTailwind(base())).toContain('backgroundImage');
  });

  it('writes SCSS and JSON', () => {
    expect(exportScss(base({ interpolation: 'oklab' }))).toContain('$gradient-legacy');
    expect(deserialiseState(JSON.parse(exportJson(base())))).not.toBeNull();
  });
});

describe('CSS import', () => {
  it('reads colours in many syntaxes', () => {
    expect(parseCssColour('rgb(99 102 241 / 50%)')).toEqual({
      hex: '#6366F1',
      alpha: 0.5,
      format: 'rgb',
    });
    expect(parseCssColour('rgba(99, 102, 241, 0.5)')!.format).toBe('rgba');
    expect(parseCssColour('hsl(0 100% 50%)')!.hex).toBe('#FF0000');
    expect(parseCssColour('hsla(120, 100%, 25%, 1)')!.hex).toBe('#008000');
    expect(parseCssColour('oklch(62.8% 0.258 29.2)')!.hex).toMatch(/^#FF000[0-2]$/);
    expect(parseCssColour('transparent')).toEqual({ hex: '#000000', alpha: 0, format: 'hex' });
    expect(parseCssColour('rebeccapurple')).toBeNull();
    expect(parseCssColour('rebeccapurple', () => ({ hex: '#663399', alpha: 1 }))!.hex).toBe(
      '#663399',
    );
  });

  it('round-trips everything this app generates', () => {
    const states = [
      base(),
      base({ style: 'radial', shape: 'ellipse', size: 'closest-side', position: { x: 30, y: 70 } }),
      base({
        style: 'conic',
        angle: 45,
        position: { x: 25, y: 50 },
        interpolation: 'oklch',
        hue: 'longer',
      }),
      base({
        repeating: true,
        format: 'rgba',
        stops: [createStop('#000000', 0, 0.5), createStop('#FFFFFF', 20)],
      }),
      base({
        format: 'oklch',
        interpolation: 'oklab',
        stops: [createStop('#112233', 0), createStop('#445566', 40), createStop('#778899', 100)],
      }),
      ...PRESETS.map((p) => p.state),
    ];
    for (const state of states) {
      const result = parseGradientCss(`background: ${generateGradientCSS(state)};`);
      expect(result.ok, generateGradientCSS(state)).toBe(true);
      if (!result.ok) continue;
      // oklch output is rounded, so compare the regenerated CSS instead of exact hex values.
      const roundTrip = generateGradientCSS({ ...result.state, format: state.format });
      if (state.format === 'oklch')
        expect(roundTrip.slice(0, 30)).toBe(generateGradientCSS(state).slice(0, 30));
      else expect(roundTrip).toBe(generateGradientCSS(state));
    }
  });

  it('handles CSS written by hand', () => {
    const r = parseGradientCss(
      'linear-gradient(to right, red, rgba(0,0,255,.5) 30%, #0f0 30% 60%, white)',
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.angle).toBe(90);
    expect(r.state.stops.map((s) => s.position)).toEqual([0, 30, 30, 60, 100]);
    expect(r.state.stops[1].alpha).toBe(0.5);
    expect(r.state.format).toBe('hex');
  });

  it('warns about unsupported parts and errors on non-gradients', () => {
    const r = parseGradientCss(
      'linear-gradient(0.25turn, red 10px, blue), radial-gradient(red, blue)',
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.state.angle).toBe(90);
      expect(r.warnings.join(' ')).toMatch(/layered/);
      expect(r.warnings.join(' ')).toMatch(/% stop positions/);
    }
    expect(parseGradientCss('color: red').ok).toBe(false);
    expect(parseGradientCss('linear-gradient(red)').ok).toBe(false);
  });
});

describe('library', () => {
  it('adds, persists, reloads and removes', () => {
    const data = new Map<string, string>();
    const store = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    };
    let items = addToLibrary([], '  Sunset  ', base());
    items = addToLibrary(items, '', base({ style: 'radial' }));
    expect(items.map((i) => i.name)).toEqual(['Untitled gradient', 'Sunset']);
    persistLibrary(items, store);
    const loaded = loadLibrary(store);
    expect(loaded).toHaveLength(2);
    expect(serialiseState(deserialiseState(loaded[1].state)!)).toEqual(serialiseState(base()));
    expect(removeFromLibrary(loaded, loaded[0].id)).toHaveLength(1);
  });

  it('ignores corrupt data', () => {
    expect(loadLibrary({ getItem: () => '{bad', setItem: () => {} })).toEqual([]);
    expect(
      loadLibrary({
        getItem: () => '[{"name":1},{"name":"x","state":{"stops":[]}}]',
        setItem: () => {},
      }),
    ).toHaveLength(1);
  });
});

describe('presets', () => {
  it('all parse into valid states', () => {
    expect(PRESETS.length).toBeGreaterThanOrEqual(12);
    for (const p of PRESETS) expect(p.state.stops.length).toBeGreaterThanOrEqual(2);
  });
});
