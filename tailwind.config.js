/** Colours are CSS variables (see src/index.css) so light/dark themes and the
 * auto-contrast control panel can swap them without duplicating classes. */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Page theme
        background: token('background'),
        foreground: token('foreground'),
        muted: token('muted'),
        'muted-foreground': token('muted-foreground'),
        border: token('border'),
        card: token('card'),
        // Control panel sitting on top of the gradient: "ink" is text, "paper" is the panel.
        ink: token('ink'),
        paper: token('paper'),
      },
      fontFamily: {
        // One characterful family for everything; mono only for code and colour values.
        sans: ['"Bricolage Grotesque Variable"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Bricolage Grotesque Variable"', 'system-ui', 'sans-serif'],
        mono: [
          '"JetBrains Mono Variable"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Consolas',
          'monospace',
        ],
      },
      fontSize: {
        // Type scale (≈ major third). Display sizes tighten their tracking.
        label: ['0.75rem', { lineHeight: '1rem', fontWeight: '600' }],
        hero: ['clamp(3rem, 8vw, 6.5rem)', { lineHeight: '0.92', letterSpacing: '-0.035em' }],
        display: ['clamp(2rem, 4.5vw, 3.25rem)', { lineHeight: '1', letterSpacing: '-0.025em' }],
      },
    },
  },
  plugins: [],
};
