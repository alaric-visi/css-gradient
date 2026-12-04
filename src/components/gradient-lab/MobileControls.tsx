import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { Code, Compass, Palette, Sliders, type LucideIcon } from 'lucide-react';
import {
  CodeSection,
  ColoursSection,
  DirectionSection,
  StyleSection,
  ToolbarButtons,
  type ControlsProps,
} from './ControlSections';

type Tab = 'colours' | 'style' | 'direction' | 'code';

const TABS: { key: Tab; label: string; icon: LucideIcon }[] = [
  { key: 'colours', label: 'Colours', icon: Palette },
  { key: 'style', label: 'Style', icon: Sliders },
  { key: 'direction', label: 'Direction', icon: Compass },
  { key: 'code', label: 'Code', icon: Code },
];

/** Bottom sheet with a tab bar for small screens. */
export function MobileControls(props: ControlsProps) {
  const [tab, setTab] = useState<Tab>('colours');
  const id = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const index = TABS.findIndex((t) => t.key === tab);

  // Arrow keys / Home / End move between tabs (WAI-ARIA tabs pattern).
  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const moves: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: TABS.length - 1,
    };
    if (!(e.key in moves)) return;
    e.preventDefault();
    const next = (moves[e.key] + TABS.length) % TABS.length;
    setTab(TABS[next].key);
    tabRefs.current[next]?.focus();
  };

  return (
    <section
      aria-label="Gradient controls"
      className="rounded-2xl border border-ink/15 bg-paper/55 shadow-xl backdrop-blur-xl"
    >
      <div className="flex items-center justify-between px-3 pt-2">
        <span className="text-sm font-semibold">Gradient</span>
        <ToolbarButtons {...props} />
      </div>

      <div
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-${tab}`}
        className="scrollbar-custom max-h-[42vh] overflow-y-auto p-4"
      >
        {tab === 'colours' && <ColoursSection {...props} />}
        {tab === 'style' && <StyleSection {...props} />}
        {tab === 'direction' && (
          <div className="flex justify-center">
            <DirectionSection {...props} />
          </div>
        )}
        {tab === 'code' && <CodeSection {...props} />}
      </div>

      <div
        role="tablist"
        aria-label="Control sections"
        className="grid grid-cols-4 border-t border-ink/10"
      >
        {TABS.map((t, i) => (
          <button
            key={t.key}
            ref={(el) => {
              tabRefs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${id}-${t.key}`}
            aria-selected={tab === t.key}
            aria-controls={`${id}-panel`}
            tabIndex={tab === t.key ? 0 : -1}
            onClick={() => setTab(t.key)}
            onKeyDown={onTabKeyDown}
            className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              tab === t.key ? 'text-ink' : 'text-ink/60 hover:text-ink'
            }`}
          >
            <t.icon size={18} aria-hidden="true" />
            {t.label}
            <span
              className={`h-0.5 w-6 rounded-full ${tab === t.key ? 'bg-ink' : 'bg-transparent'}`}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
