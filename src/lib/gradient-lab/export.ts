import { generateGradientCSS, needsFallback } from './css';
import { serialiseState, type GradientState } from './model';
import { averageColour } from './render';

export const TEXT_EXPORTS = ['css', 'variables', 'tailwind', 'scss', 'json'] as const;
export type TextExport = (typeof TEXT_EXPORTS)[number];

/** Feature query that is true in browsers that understand the modern syntax in use. */
function supportsQuery(state: GradientState): string {
  return state.interpolation !== 'srgb'
    ? '(background: linear-gradient(in oklab, red, blue))'
    : '(color: oklch(0% 0 0))';
}

export function exportCss(state: GradientState): string {
  const lines = [`  background-color: ${averageColour(state)};`];
  if (needsFallback(state))
    lines.push(`  background-image: ${generateGradientCSS(state, { legacy: true })};`);
  lines.push(`  background-image: ${generateGradientCSS(state)};`);
  return `.gradient {\n${lines.join('\n')}\n}\n`;
}

export function exportVariables(state: GradientState): string {
  const usage = `\n.gradient {\n  background-color: var(--gradient-fallback);\n  background-image: var(--gradient);\n}\n`;
  const fallback = `  --gradient-fallback: ${averageColour(state)};`;
  if (!needsFallback(state)) {
    return `:root {\n${fallback}\n  --gradient: ${generateGradientCSS(state)};\n}\n${usage}`;
  }
  // Custom properties can't fall back declaration-by-declaration, so use @supports.
  return `:root {\n${fallback}\n  --gradient: ${generateGradientCSS(state, { legacy: true })};\n}\n\n@supports ${supportsQuery(state)} {\n  :root {\n    --gradient: ${generateGradientCSS(state)};\n  }\n}\n${usage}`;
}

/** Tailwind arbitrary values can't contain spaces: they become underscores. */
export function tailwindArbitrary(css: string): string {
  return `bg-[${css.replace(/_/g, '\\_').replace(/,\s+/g, ',').replace(/\s+/g, '_')}]`;
}

export function exportTailwind(state: GradientState): string {
  const css = generateGradientCSS(state);
  return `<!-- Use directly as a class -->
<div class="${tailwindArbitrary(css)}"></div>

// …or name it in tailwind.config.js (Tailwind v3)
export default {
  theme: {
    extend: {
      backgroundImage: {
        'brand-gradient': '${css}',
      },
    },
  },
};
// then: <div class="bg-brand-gradient"></div>

/* Tailwind v4: add to your CSS, then use class="bg-brand-gradient" */
@utility bg-brand-gradient {
  background-image: ${css};
}
`;
}

export function exportScss(state: GradientState): string {
  const vars = [`$gradient-fallback: ${averageColour(state)};`];
  if (needsFallback(state))
    vars.push(`$gradient-legacy: ${generateGradientCSS(state, { legacy: true })};`);
  vars.push(`$gradient: ${generateGradientCSS(state)};`);
  const body = needsFallback(state)
    ? '  background-color: $gradient-fallback;\n  background-image: $gradient-legacy;\n  background-image: $gradient;'
    : '  background-color: $gradient-fallback;\n  background-image: $gradient;';
  return `${vars.join('\n')}\n\n@mixin gradient-background {\n${body}\n}\n\n.gradient {\n  @include gradient-background;\n}\n`;
}

export function exportJson(state: GradientState): string {
  return `${JSON.stringify(serialiseState(state), null, 2)}\n`;
}

export function exportText(kind: TextExport, state: GradientState): string {
  switch (kind) {
    case 'variables':
      return exportVariables(state);
    case 'tailwind':
      return exportTailwind(state);
    case 'scss':
      return exportScss(state);
    case 'json':
      return exportJson(state);
    default:
      return exportCss(state);
  }
}

export const EXPORT_FILENAMES: Record<TextExport, string> = {
  css: 'gradient.css',
  variables: 'gradient-variables.css',
  tailwind: 'gradient-tailwind.txt',
  scss: '_gradient.scss',
  json: 'gradient.json',
};
