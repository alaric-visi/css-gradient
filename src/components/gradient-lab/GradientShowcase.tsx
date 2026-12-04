import { useState, type CSSProperties, type ReactNode } from 'react';
import {
  Bell,
  CalendarDays,
  Check,
  Moon,
  Pause,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Sun,
  Users,
} from 'lucide-react';
import { AppHeader } from './AppHeader';
import { Landscape } from './showcase/Landscape';
import { formatColour } from '../../lib/gradient-lab/colour';
import { pickPanelTone } from '../../lib/gradient-lab/contrast';
import { generateGradientCSS, spectrumCSS } from '../../lib/gradient-lab/css';
import { sortStops, type GradientState, type GradientStyle } from '../../lib/gradient-lab/model';
import type { GradientAction } from '../../lib/gradient-lab/reducer';

export interface GradientShowcaseProps {
  state: GradientState;
  dispatch: (action: GradientAction) => void;
  onBack: () => void;
}

const STYLES: GradientStyle[] = ['linear', 'radial', 'conic'];

/** A titled block of the showcase with a one-line note on the technique. */
function Section({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  const id = `showcase-${title.toLowerCase().replace(/\W+/g, '-')}`;
  return (
    <section aria-labelledby={id} className="space-y-5">
      <div className="max-w-2xl">
        <h2 id={id} className="text-2xl font-semibold tracking-[-0.015em]">
          {title}
        </h2>
        <p className="mt-1 text-muted-foreground">{note}</p>
      </div>
      {children}
    </section>
  );
}

const CHART = [12, 18, 15, 24, 22, 31, 28, 36, 33, 41, 46, 44];

const GradientShowcase = ({ state, dispatch, onBack }: GradientShowcaseProps) => {
  const [surface, setSurface] = useState<'light' | 'dark'>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  );
  const gradient = generateGradientCSS(state);
  const stops = sortStops(state.stops);
  const first = stops[0];
  // Text placed directly on the gradient uses whichever of black/white reads best.
  const onGradient = `tone-${pickPanelTone(stops)} text-ink`;
  const fill: CSSProperties = { background: gradient };
  const textFill: CSSProperties = { backgroundImage: gradient };
  const border = (inner = 'rgb(var(--card))'): CSSProperties => ({
    border: '2px solid transparent',
    background: `linear-gradient(${inner}, ${inner}) padding-box, ${gradient} border-box`,
  });
  const maskColour = formatColour(first.colour, Math.min(1, first.alpha) * 0.92, 'rgba');

  const chartPoints = CHART.map((v, i) => [(i / (CHART.length - 1)) * 300, 110 - v * 2]);
  const line = chartPoints.map(([x, y]) => `${x},${y}`).join(' ');

  return (
    <div className="scrollbar-page absolute inset-0 flex flex-col overflow-y-auto bg-background text-foreground">
      <AppHeader
        title="Showcase"
        gradient={gradient}
        spectrum={spectrumCSS(state)}
        onBack={onBack}
        backLabel="Back to designer"
      />

      <div
        className={`${surface === 'light' ? 'light-scope' : 'dark'} flex-1 bg-background text-foreground`}
      >
        <main className="mx-auto w-full max-w-6xl space-y-20 px-5 pb-36 pt-10 md:px-8 md:pt-14">
          <div className="max-w-3xl">
            <h2 className="font-display text-hero font-bold">Your gradient, in context.</h2>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">
              Real interface patterns built from the colours you’re designing. Change colours and
              style in the bar below and every example updates.
            </p>
          </div>

          {/* Landing page hero */}
          <Section
            title="Landing page"
            note="A full-bleed hero: text colour switches between black and white to stay readable."
          >
            <div className={`${onGradient} overflow-hidden rounded-3xl`} style={fill}>
              <div className="flex items-center justify-between px-6 py-5 md:px-10">
                <span className="text-lg font-bold tracking-[-0.02em]">Velloway</span>
                <nav
                  aria-label="Example navigation"
                  className="hidden gap-7 text-sm font-medium text-ink/80 md:flex"
                >
                  <span>Trips</span>
                  <span>Groups</span>
                  <span>Pricing</span>
                </nav>
                <span className="rounded-full border border-ink/30 px-4 py-1.5 text-sm font-medium">
                  Sign in
                </span>
              </div>
              <div className="grid items-center gap-10 px-6 pb-12 pt-6 md:grid-cols-[1.2fr_1fr] md:px-10 md:pb-16 md:pt-10">
                <div>
                  <p className="font-display text-display font-bold">
                    Plan trips your whole group agrees on.
                  </p>
                  <p className="mt-5 max-w-md text-lg text-ink/80">
                    Share ideas, vote on dates and keep everyone’s bookings in one place.
                  </p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <span className="rounded-full bg-ink px-5 py-2.5 font-semibold text-paper">
                      Start a trip
                    </span>
                    <span className="rounded-full border border-ink/40 px-5 py-2.5 font-semibold">
                      See how it works
                    </span>
                  </div>
                </div>
                <div className="light-scope rounded-2xl bg-background p-5 text-foreground shadow-2xl">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold">Lisbon, 12–16 May</p>
                    <span className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Users size={14} aria-hidden="true" /> 6
                    </span>
                  </div>
                  <ul className="mt-4 space-y-3 text-sm">
                    {[
                      ['Flights booked', '5 of 6', 0.83],
                      ['Apartment deposit', 'Paid', 1],
                      ['Day trip to Sintra', '4 votes', 0.66],
                    ].map(([label, value, progress]) => (
                      <li key={label as string}>
                        <div className="flex justify-between">
                          <span>{label}</span>
                          <span className="text-muted-foreground">{value}</span>
                        </div>
                        <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                          <div
                            className="h-full rounded-full"
                            style={{ ...fill, width: `${(progress as number) * 100}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </Section>

          {/* Components */}
          <Section
            title="Buttons, borders and small parts"
            note="Gradients work best in small doses: an accent, a border, a progress fill."
          >
            <div className="grid gap-6 rounded-3xl border border-border bg-card p-6 md:grid-cols-2 md:p-10">
              <div className="flex flex-wrap items-center gap-3">
                <span
                  className={`${onGradient} rounded-xl px-5 py-3 font-semibold shadow-lg`}
                  style={fill}
                >
                  Create account
                </span>
                <span className="rounded-xl px-5 py-[10px] font-semibold" style={border()}>
                  Invite friends
                </span>
                <span className="gradient-text px-2 py-3 font-semibold" style={textFill}>
                  Learn more
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-5">
                {['MK', 'JT', 'AR'].map((initials) => (
                  <span key={initials} className="rounded-full p-[3px]" style={fill}>
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-card text-sm font-semibold">
                      {initials}
                    </span>
                  </span>
                ))}
                <span className="flex items-center gap-2 text-sm">
                  <span className="relative h-7 w-12 rounded-full" style={fill}>
                    <span className="absolute right-1 top-1 h-5 w-5 rounded-full bg-white shadow" />
                  </span>
                  Notifications on
                </span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Uploading photos</span>
                  <span className="tabular-nums text-muted-foreground">72%</span>
                </div>
                <div className="h-2.5 rounded-full bg-muted">
                  <div className="h-full w-[72%] rounded-full" style={fill} />
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-xl p-3" style={border()}>
                <Search size={18} className="text-muted-foreground" aria-hidden="true" />
                <span className="text-muted-foreground">Search destinations</span>
                <kbd className="ml-auto rounded-md border border-border px-1.5 text-xs text-muted-foreground">
                  /
                </kbd>
              </div>
            </div>
          </Section>

          {/* Pricing */}
          <Section
            title="Pricing"
            note="One plan singled out with a gradient border and badge; the others stay quiet."
          >
            <div className="grid gap-5 md:grid-cols-3 md:items-center">
              {[
                { name: 'Solo', price: '£0', features: ['1 trip at a time', 'Up to 4 people'] },
                {
                  name: 'Group',
                  price: '£6',
                  features: ['Unlimited trips', 'Up to 20 people', 'Shared budgets'],
                  featured: true,
                },
                {
                  name: 'Club',
                  price: '£18',
                  features: ['Everything in Group', 'Admin controls', 'Priority support'],
                },
              ].map((plan) => (
                <div
                  key={plan.name}
                  className={`rounded-2xl p-6 ${plan.featured ? 'shadow-xl md:py-9' : 'border border-border bg-card'}`}
                  style={plan.featured ? border() : undefined}
                >
                  <div className="flex items-center justify-between">
                    <p className="font-semibold">{plan.name}</p>
                    {plan.featured && (
                      <span
                        className={`${onGradient} rounded-full px-2.5 py-0.5 text-xs font-semibold`}
                        style={fill}
                      >
                        Most popular
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-4xl font-bold tracking-[-0.02em]">
                    {plan.price}
                    <span className="text-base font-normal text-muted-foreground"> / month</span>
                  </p>
                  <ul className="mt-5 space-y-2 text-sm">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-2">
                        <Check size={15} aria-hidden="true" className="text-muted-foreground" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <span
                    className={`mt-6 block rounded-xl py-2.5 text-center text-sm font-semibold ${
                      plan.featured ? onGradient : 'border border-border'
                    }`}
                    style={plan.featured ? fill : undefined}
                  >
                    {plan.featured ? 'Start free trial' : `Choose ${plan.name}`}
                  </span>
                </div>
              ))}
            </div>
          </Section>

          {/* App screens */}
          <Section
            title="App screens"
            note="As artwork, as a header behind content, and as a chart fill."
          >
            <div className="grid items-start gap-8 md:grid-cols-[minmax(0,320px)_1fr]">
              <div className="mx-auto w-full max-w-[320px] rounded-[2.6rem] border-[10px] border-foreground/90 bg-background shadow-2xl">
                <div className="overflow-hidden rounded-[2rem]">
                  <div className="px-5 pb-5 pt-6">
                    <div className="mx-auto mb-5 h-5 w-24 rounded-full bg-foreground/90" />
                    <p className="text-xs text-muted-foreground">Now playing</p>
                    <div className="mt-3 aspect-square w-full rounded-2xl shadow-lg" style={fill} />
                    <p className="mt-4 text-lg font-semibold">Long Way Round</p>
                    <p className="text-sm text-muted-foreground">The Quiet Harbours</p>
                    <div className="mt-4 h-1 rounded-full bg-muted">
                      <div className="h-full w-2/5 rounded-full" style={fill} />
                    </div>
                    <div className="mt-5 flex items-center justify-center gap-8">
                      <SkipBack size={22} aria-hidden="true" />
                      <span
                        className={`${onGradient} flex h-14 w-14 items-center justify-center rounded-full`}
                        style={fill}
                      >
                        <Pause size={22} aria-hidden="true" />
                      </span>
                      <SkipForward size={22} aria-hidden="true" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid gap-5">
                <div className="overflow-hidden rounded-2xl border border-border bg-card">
                  <div
                    className={`${onGradient} flex items-end justify-between px-6 pb-5 pt-10`}
                    style={fill}
                  >
                    <div>
                      <p className="text-sm text-ink/80">Good morning, Maya</p>
                      <p className="text-2xl font-semibold">3 things need you today</p>
                    </div>
                    <Bell size={20} aria-hidden="true" />
                  </div>
                  <ul className="divide-y divide-border">
                    {[
                      ['Approve the Lisbon budget', 'Due today'],
                      ['Vote on the Sintra day trip', '2 votes left'],
                      ['Upload passport details', 'Due Friday'],
                    ].map(([task, meta]) => (
                      <li
                        key={task}
                        className="flex items-center justify-between gap-4 px-6 py-3.5 text-sm"
                      >
                        <span className="flex items-center gap-3">
                          <CalendarDays
                            size={16}
                            aria-hidden="true"
                            className="text-muted-foreground"
                          />
                          {task}
                        </span>
                        <span className="shrink-0 text-muted-foreground">{meta}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-border bg-card p-6">
                  <div className="flex items-baseline justify-between">
                    <p className="font-semibold">Group spending</p>
                    <p className="text-2xl font-bold tabular-nums">£4,280</p>
                  </div>
                  <svg
                    viewBox="0 0 300 120"
                    className="mt-4 h-40 w-full"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="chart-stroke" x1="0" y1="0" x2="1" y2="0">
                        {stops.map((s) => (
                          <stop key={s.id} offset={`${s.position}%`} stopColor={s.colour} />
                        ))}
                      </linearGradient>
                      <linearGradient id="chart-fade" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="white" stopOpacity="0.45" />
                        <stop offset="1" stopColor="white" stopOpacity="0" />
                      </linearGradient>
                      <mask id="chart-mask">
                        <rect width="300" height="120" fill="url(#chart-fade)" />
                      </mask>
                    </defs>
                    <polygon
                      points={`0,120 ${line} 300,120`}
                      fill="url(#chart-stroke)"
                      mask="url(#chart-mask)"
                    />
                    <polyline
                      points={line}
                      fill="none"
                      stroke="url(#chart-stroke)"
                      strokeWidth="3"
                      vectorEffect="non-scaling-stroke"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                    <span>Jan</span>
                    <span>Jun</span>
                    <span>Dec</span>
                  </div>
                </div>
              </div>
            </div>
          </Section>

          {/* Imagery */}
          <Section
            title="Over imagery"
            note="An overlay for mood, a duotone for brand colour, and a fade that keeps captions readable."
          >
            <div className="grid gap-5 md:grid-cols-3">
              <figure>
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl">
                  <Landscape
                    title="Mountain ridges under a pale sky"
                    className="absolute inset-0 h-full w-full"
                  />
                  <div className="absolute inset-0 opacity-60" style={fill} />
                </div>
                <figcaption className="mt-2 text-sm text-muted-foreground">
                  Overlay at 60% opacity
                </figcaption>
              </figure>
              <figure>
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl">
                  <Landscape
                    title="Mountain ridges under a pale sky"
                    className="absolute inset-0 h-full w-full"
                  />
                  <div className="absolute inset-0 mix-blend-color" style={fill} />
                </div>
                <figcaption className="mt-2 text-sm text-muted-foreground">
                  Duotone (colour blend)
                </figcaption>
              </figure>
              <figure>
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl">
                  <Landscape
                    title="Mountain ridges under a pale sky"
                    className="absolute inset-0 h-full w-full"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `linear-gradient(to top, ${maskColour}, transparent 55%)`,
                    }}
                  />
                  <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                    <p className="text-xl font-semibold">Cairngorms, day two</p>
                    <p className="text-sm text-white/85">
                      A fade from your first colour keeps text legible.
                    </p>
                  </div>
                </div>
                <figcaption className="mt-2 text-sm text-muted-foreground">Caption fade</figcaption>
              </figure>
            </div>
          </Section>

          {/* Type */}
          <Section
            title="Type"
            note="Gradient text suits large, heavy type. Check contrast before using it for anything people need to read."
          >
            <p
              className="gradient-text inline-block font-display text-[clamp(3.5rem,12vw,9rem)] font-extrabold leading-[0.9] tracking-[-0.045em]"
              style={textFill}
            >
              Wander
              <br />
              further.
            </p>
          </Section>
        </main>
      </div>

      {/* Colour dock: edit the gradient without leaving the page. */}
      <aside
        aria-label="Edit gradient"
        className="pointer-events-none sticky bottom-0 z-40 flex justify-center px-3 pb-4"
      >
        <div
          role="toolbar"
          aria-label="Gradient colours and style"
          className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border border-border bg-background/90 p-2 shadow-2xl backdrop-blur-xl"
        >
          <div className="flex items-center gap-1.5 pl-1">
            {stops.map((stop, i) => (
              <input
                key={stop.id}
                type="color"
                aria-label={`Stop ${i + 1} colour`}
                value={stop.colour.toLowerCase()}
                onChange={(e) =>
                  dispatch({ type: 'setStopColour', id: stop.id, colour: e.target.value })
                }
                className="h-11 w-11 shrink-0 cursor-pointer rounded-lg border border-border bg-transparent md:h-9 md:w-9"
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => dispatch({ type: 'randomiseAll' })}
            className="header-btn h-11 shrink-0 md:h-9"
            aria-label="Randomise colours"
            title="Randomise colours"
          >
            <Shuffle size={17} />
          </button>
          <span aria-hidden="true" className="h-6 w-px shrink-0 bg-border max-sm:hidden" />
          <div role="group" aria-label="Style" className="flex shrink-0 gap-0.5">
            {STYLES.map((style) => (
              <button
                key={style}
                type="button"
                aria-pressed={state.style === style}
                onClick={() => dispatch({ type: 'setStyle', style })}
                className={`h-11 rounded-lg px-3 text-sm font-medium capitalize transition-colors md:h-9 ${
                  state.style === style
                    ? 'bg-foreground text-background'
                    : 'text-foreground/75 hover:bg-muted'
                }`}
              >
                {style}
              </button>
            ))}
          </div>
          <span aria-hidden="true" className="h-6 w-px shrink-0 bg-border max-sm:hidden" />
          <div role="group" aria-label="Preview background" className="flex shrink-0 gap-0.5">
            {(
              [
                ['light', Sun, 'Light background'],
                ['dark', Moon, 'Dark background'],
              ] as const
            ).map(([key, Icon, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={surface === key}
                aria-label={label}
                title={label}
                onClick={() => setSurface(key)}
                className={`flex h-11 w-11 items-center justify-center rounded-lg transition-colors md:h-9 md:w-9 ${
                  surface === key
                    ? 'bg-foreground text-background'
                    : 'text-foreground/75 hover:bg-muted'
                }`}
              >
                <Icon size={17} />
              </button>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
};

export default GradientShowcase;
