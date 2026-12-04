import { oklchToHex } from './oklab';

type Random = () => number;

const SCHEMES = ['analogous', 'complementary', 'triadic', 'split', 'monochrome'] as const;
export type HarmonyScheme = (typeof SCHEMES)[number];

const between = (random: Random, min: number, max: number) => min + random() * (max - min);

/** Hue offsets (degrees) from the base hue for each scheme. */
function hueOffsets(scheme: HarmonyScheme, count: number, random: Random): number[] {
  switch (scheme) {
    case 'complementary':
      return Array.from(
        { length: count },
        (_, i) => (i % 2 === 0 ? 0 : 180) + between(random, -12, 12),
      );
    case 'triadic':
      return Array.from({ length: count }, (_, i) => (i % 3) * 120 + between(random, -10, 10));
    case 'split':
      return Array.from({ length: count }, (_, i) => [0, 150, 210][i % 3] + between(random, -8, 8));
    case 'monochrome':
      return Array.from({ length: count }, () => between(random, -8, 8));
    default: {
      // Analogous: a gentle sweep of up to ~90° across the stops.
      const spread = between(random, 40, 90);
      return Array.from({ length: count }, (_, i) =>
        count === 1 ? 0 : (i / (count - 1)) * spread,
      );
    }
  }
}

/**
 * A palette of `count` colours that work together: a random base hue, a colour
 * harmony scheme, and lightness/chroma kept in a pleasant range (in OKLCH, so
 * steps look even), then mapped into sRGB.
 */
export function harmoniousPalette(
  count: number,
  random: Random = Math.random,
  scheme?: HarmonyScheme,
): string[] {
  const chosen = scheme ?? SCHEMES[Math.floor(random() * SCHEMES.length)];
  const base = random() * 360;
  const offsets = hueOffsets(chosen, count, random);
  // Lightness ramps across the stops (sometimes light→dark, sometimes dark→light) for depth.
  const [lStart, lEnd] = random() < 0.5 ? [0.82, 0.5] : [0.5, 0.82];
  return offsets.map((offset, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const l =
      (chosen === 'monochrome' ? lStart + (lEnd - lStart) * t : between(random, 0.55, 0.8)) +
      between(random, -0.04, 0.04);
    const c = chosen === 'monochrome' ? between(random, 0.08, 0.16) : between(random, 0.11, 0.2);
    return oklchToHex(l, c, (((base + offset) % 360) + 360) % 360);
  });
}

/** One colour in a pleasant lightness/chroma range. */
export function pleasantColour(random: Random = Math.random): string {
  return oklchToHex(between(random, 0.5, 0.85), between(random, 0.1, 0.2), random() * 360);
}
