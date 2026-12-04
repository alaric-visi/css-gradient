# CSS Gradient Lab

A TypeScript, React 19, Vite, and Tailwind CSS studio for designing linear, radial, and conic CSS gradients in sRGB, OKLab, and OKLCH, verifying worst-case WCAG text contrast, previewing across live UI contexts, and exporting production-ready code and raster/vector assets.

![The designer: controls panel on the left, a full-screen OKLCH gradient on the right](docs/screenshots/designer.png)

| Showcase                                                                            | Phone preview                                                                       | Mobile                                                                                  |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| ![Landing page and UI parts built from the gradient](docs/screenshots/showcase.png) | ![A radial gradient previewed in a phone frame](docs/screenshots/phone-preview.png) | ![The designer on a phone, with the tabbed controls sheet](docs/screenshots/mobile.png) |

| Export dialog                                                                                 | Library & CSS import                                                                              |
| --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| ![Exporting gradients as CSS, Tailwind, SCSS, JSON, SVG and PNG](docs/screenshots/export.png) | ![Curated presets, saved browser library and CSS gradient importer](docs/screenshots/library.png) |

## Features

- **Gradient types:** linear, radial, and conic gradients, optionally repeating (`repeating-*`).
- **Multi-stop editor:** 2–8 colour stops — click the gradient bar to add, drag or use arrow keys to reposition, `Delete` to remove, and adjust per-stop alpha/opacity.
- **Geometry controls:** free-rotation angle dial plus 8 directional presets; draggable centre point for radial and conic gradients; radial shape (`circle` / `ellipse`) and sizing keywords (`farthest-corner`, `farthest-side`, `closest-corner`, `closest-side`).
- **Perceptual colour spaces:** interpolate in sRGB, OKLab, or OKLCH (with optional `longer hue` interpolation). Generated CSS includes a legacy fallback declaration before modern `in oklch` / `in oklab` syntax.
- **Colour output formats:** HEX (8-digit when transparent), `rgba()`, `hsla()`, `rgb()`, `hsl()`, and `oklch()`.
- **Multi-format export:** CSS (with solid fallback colour), CSS custom properties (`@supports`-guarded for modern colour spaces), Tailwind CSS (arbitrary utility + v3/v4 config), SCSS, JSON, SVG (linear/radial), and PNG up to `8192px`. SVG and PNG exports are drawn by an internal renderer that matches browser CSS output to within ~1/255 per channel.
- **Library & CSS importer:** 16 curated presets, local saved gradients (`localStorage`), and a CSS gradient parser that converts pasted CSS gradients back into editable state with diagnostic notes for unsupported constructs.
- **OKLCH harmony generator:** smarter randomisation using analogous, complementary, triadic, split-complementary, and monochrome harmonies computed in OKLCH.
- **WCAG text contrast analysis:** computes worst-case contrast ratio and WCAG grade (AAA / AA / AA Large / Fail) for white, black, and custom foreground text sampled across the entire gradient.
- **Preview modes & live showcase:** full-screen, card, and phone frame previews (with optional alpha checkerboard), plus an interactive component showcase (hero, buttons/borders, pricing, app UI, charts, and code-drawn landscape imagery) on light or dark surfaces with an inline stop bar.
- **Shareable URLs & history:** live URL synchronisation, coalesced undo/redo history, keyboard shortcuts, and automatic light/dark UI theming.

## Tech Stack

| Layer        | Technology                                                                    |
| ------------ | ----------------------------------------------------------------------------- |
| UI Framework | React 19, TypeScript 5.9 (strict mode)                                        |
| Build Tool   | Vite 6 (`@vitejs/plugin-react`)                                               |
| Styling      | Tailwind CSS 3.4, CSS custom properties                                       |
| Typography   | Bricolage Grotesque & JetBrains Mono (self-hosted via `@fontsource-variable`) |
| Icons        | `lucide-react`                                                                |
| Testing      | Vitest 3.2 (97 unit tests across 9 test suites)                               |
| Quality      | ESLint 9 (`typescript-eslint`, `react-hooks`, `jsx-a11y`), Prettier 3         |

## Getting Started

Requires **Node.js >= 20**.

```bash
npm install
npm run dev
```

Build and preview the production bundle locally:

```bash
npm run build
npm run preview
```

## Scripts

| Script                 | Description                                           |
| ---------------------- | ----------------------------------------------------- |
| `npm run dev`          | Start the Vite dev server                             |
| `npm run build`        | Type-check (`tsc -b`) and build into `dist/`          |
| `npm run preview`      | Serve the production `dist/` bundle locally           |
| `npm run typecheck`    | Strict TypeScript check (`tsc -b --noEmit`)           |
| `npm run lint`         | Run ESLint (TypeScript, React hooks, accessibility)   |
| `npm run format`       | Format all files with Prettier                        |
| `npm run format:check` | Verify Prettier formatting without modifying files    |
| `npm test`             | Run the Vitest unit test suite once                   |
| `npm run test:watch`   | Run Vitest in watch mode                              |
| `npm run check`        | Run typecheck + lint + format check + tests (CI gate) |

CI runs [`.github/workflows/ci.yml`](.github/workflows/ci.yml) on pushes to `main` and on pull requests (Node 22, `npm ci`, `typecheck`, `lint`, `format:check`, `test`, `build`).

## Technical Architecture

### State Management & History

Gradient state is centralised in `useGradientState` (`src/hooks/useGradientState.ts`), backed by a pure reducer (`src/lib/gradient-lab/reducer.ts`) wrapped in an undo/redo history stack (`src/lib/gradient-lab/history.ts`).

- **Data model** (`src/lib/gradient-lab/model.ts`): represents colour stops (`colour`, `alpha`, `position`), gradient style, colour format, angle, centre coordinates, repeating flag, radial shape/size, and interpolation space/hue method.
- **Coalesced undo:** rapid continuous mutations (dragging a colour picker, scrubbing a stop, holding an arrow key) merge into a single history entry.
- **Validation & migration:** all data read from URL query parameters or `localStorage` passes through `sanitiseState`, guaranteeing valid CSS output and automatically migrating legacy state schemas.
- **Initialisation order:** URL query parameters take precedence, followed by saved `localStorage` state, falling back to defaults. Every mutation is mirrored back into the URL via `history.replaceState`.

### Colour Science & Rendering Pipeline

- **OKLab / OKLCH mathematics** (`src/lib/gradient-lab/oklab.ts`): implements sRGB ↔ linear sRGB ↔ OKLab ↔ OKLCH conversions, shortest/longer hue interpolation, and sRGB gamut mapping so perceptual blends remain accurate across both CSS output and custom raster/vector exports.
- **Harmony palettes** (`src/lib/gradient-lab/harmony.ts`): generates perceptually balanced multi-stop palettes in OKLCH rather than naive random RGB/HSL picks.
- **Canvas & SVG renderer** (`src/lib/gradient-lab/render.ts`): evaluates linear, radial, and conic gradients per pixel for high-resolution PNG export (up to `8192px`) and synthesises matching SVG gradients, while also powering dense gradient sampling for worst-case WCAG contrast checks (`src/lib/gradient-lab/contrast.ts`).
- **CSS generator & exporter** (`src/lib/gradient-lab/css.ts`, `src/lib/gradient-lab/export.ts`): emits standards-compliant CSS with progressive fallbacks, `@supports`-guarded custom properties, Tailwind v3/v4 snippets, SCSS variables, and structured JSON.
- **CSS gradient parser** (`src/lib/gradient-lab/parse.ts`): tokenises and parses pasted CSS `linear-gradient`, `radial-gradient`, `conic-gradient`, and `repeating-*` declarations back into the internal model, surfacing warnings when unsupported syntax is encountered.

### URL Format

```text
?stops=6366F1,06B6D4                   evenly spaced stops (8-digit hex adds alpha)
?stops=6366F1-0,06B6D480-70            explicit stop positions in %
&style=linear|radial|conic
&format=hex|rgba|hsla|rgb|hsl|oklch
&angle=135                             linear angle / conic start angle
&at=100,100                            radial/conic centre in % (x,y)

Only written when non-default:
&rep=1                                 repeating gradient
&shape=ellipse                         radial shape (default: circle)
&size=closest-side                     radial size (default: farthest-corner)
&in=oklab|oklch                        blending colour space (default: sRGB)
&hue=longer                            longer hue path (OKLCH only)
```

A URL containing `stops` describes the complete gradient (omitted parameters default cleanly). Legacy links (`?c1=…&c2=…&dir=SE&style=…&format=…`) remain backwards-compatible.

## Keyboard Shortcuts

| Keys                         | Action                                   |
| ---------------------------- | ---------------------------------------- |
| `Space`                      | Randomise all colours                    |
| `C`                          | Copy CSS                                 |
| `←` / `→`                    | Rotate 15° (hold `Shift` for 1°)         |
| `1` / `2` / `3`              | Linear / radial / conic                  |
| `H`                          | Hide or show the controls                |
| `P`                          | Switch preview: full screen, card, phone |
| `S`                          | Open the showcase                        |
| `L`                          | Open the library                         |
| `E`                          | Export                                   |
| `⌘/Ctrl Z`                   | Undo                                     |
| `⌘/Ctrl Shift Z`, `⌘/Ctrl Y` | Redo                                     |
| `?`                          | Show the shortcuts list                  |

Shortcuts are ignored while typing in form inputs.

## Design & Theming Notes

- **Neutral chrome:** the only colour in the UI is the user's gradient — mirrored in the wordmark swatch, the header strip, and a live SVG favicon (`useLiveFavicon.ts`).
- **Self-hosted typography:** Bricolage Grotesque (variable optical sizing) for UI and JetBrains Mono for code and colour tokens, bundled via Fontsource with zero external font requests.
- **Adaptive surface contrast:** CSS variables in `src/index.css` (mapped in `tailwind.config.js`) separate page theme tokens (`background`, `foreground`, `muted`, `muted-foreground`, `border`, `card`) from floating panel tokens (`ink`, `paper`), which dynamically switch between `.tone-dark` and `.tone-light` based on contrast against the active gradient.
- **Offline-ready showcase:** showcase imagery (`src/components/gradient-lab/showcase/Landscape.tsx`) is procedurally drawn in SVG/code with no external image dependencies.

## Project Structure

```text
src/
├── App.tsx, main.tsx, index.css
├── hooks/
│   ├── useGradientState.ts         state hook (URL + localStorage sync)
│   ├── useKeyboardShortcuts.ts     global shortcuts with input guards
│   ├── useLibrary.ts               saved gradients persistence
│   ├── useLiveFavicon.ts           dynamic gradient SVG favicon
│   ├── usePreviewMode.ts           full-screen / card / phone preview state
│   ├── useIsDark.ts, useToast.ts   theme observer and toast notifications
├── components/gradient-lab/
│   ├── GradientDesigner.tsx        main workspace
│   ├── GradientShowcase.tsx        live UI component showcase
│   ├── ControlSections.tsx         control panel layout
│   ├── MobileControls.tsx          responsive tabbed sheet for mobile
│   ├── StopEditor.tsx              gradient bar with draggable stops
│   ├── ColourPicker.tsx            swatch + validated hex input
│   ├── AngleDial.tsx, CentreHandle.tsx, DirectionPicker.tsx
│   ├── StyleSelector.tsx, FormatSelector.tsx, OptionGroup.tsx
│   ├── NumberField.tsx, Switch.tsx, CodeOutput.tsx, ThemeToggle.tsx
│   ├── ExportDialog.tsx, LibraryDialog.tsx, ContrastSection.tsx
│   ├── AboutDialog.tsx, ShortcutsDialog.tsx, AppHeader.tsx, Toast.tsx
│   ├── PreviewStage.tsx            full-screen / card / phone previews
│   ├── Modal.tsx, Tabs.tsx         native <dialog> + WAI-ARIA tabs
│   ├── showcase/Landscape.tsx      code-drawn artwork for showcase
│   └── GradientLabLoader.tsx       animated loader component
└── lib/
    ├── clipboard.ts, download.ts, resolveCssColour.ts
    └── gradient-lab/
        ├── colour.ts               hex parsing, conversions, formatting
        ├── model.ts                types, defaults, validation, migration
        ├── css.ts                  CSS gradient generation
        ├── url.ts                  URL encode/decode
        ├── storage.ts              localStorage load/save
        ├── reducer.ts              pure state transitions
        ├── history.ts              coalesced undo/redo stack
        ├── oklab.ts                OKLab/OKLCH maths, gamut mapping, blending
        ├── harmony.ts              OKLCH colour harmony palettes
        ├── contrast.ts             adaptive panel tone & WCAG contrast helpers
        ├── render.ts               canvas/SVG renderer & contrast sampling
        ├── export.ts               CSS/variables/Tailwind/SCSS/JSON exports
        ├── parse.ts                CSS gradient parser & importer
        ├── presets.ts, library.ts  curated presets & saved library helpers
        └── *.test.ts               Vitest unit tests (97 tests)
```
