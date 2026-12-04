import type { ReactNode } from 'react';
import { Grid2x2, Maximize, RectangleHorizontal, Smartphone, type LucideIcon } from 'lucide-react';
import type { PreviewMode } from '../../hooks/usePreviewMode';

interface PreviewStageProps {
  mode: PreviewMode;
  checker: boolean;
  gradient: string;
  /** Leave room for the controls panel/sheet when framing the gradient. */
  panelVisible: boolean;
  /** Overlays that sit on the gradient itself (e.g. the centre crosshair). */
  overlay?: ReactNode;
}

/** Draws the gradient full-bleed, in a card, or in a phone frame. */
export function PreviewStage({
  mode,
  checker,
  gradient,
  panelVisible,
  overlay,
}: PreviewStageProps) {
  const surface = (
    <div className={`absolute inset-0 rounded-[inherit] ${checker ? 'checkerboard' : ''}`}>
      <div className="absolute inset-0 rounded-[inherit]" style={{ background: gradient }} />
      {overlay}
    </div>
  );

  if (mode === 'fill') return surface;

  const padding = panelVisible ? 'md:pl-[396px] max-md:pb-[min(52vh,440px)]' : '';
  return (
    <div className={`absolute inset-0 flex items-center justify-center p-6 md:p-10 ${padding}`}>
      {mode === 'card' ? (
        <div
          className="relative aspect-[16/10] rounded-3xl shadow-2xl ring-1 ring-black/10"
          style={{ width: 'min(860px, 100%, calc((100dvh - 230px) * 1.6))' }}
        >
          {surface}
        </div>
      ) : (
        <div
          className="relative aspect-[9/19.5] rounded-[2.75rem] border-[10px] border-neutral-900 bg-neutral-900 shadow-2xl"
          style={{ width: 'min(330px, 100%, calc((100dvh - 210px) * 0.4615))' }}
        >
          <div className="absolute inset-0 overflow-hidden rounded-[2.1rem]">{surface}</div>
          <div
            aria-hidden="true"
            className="absolute left-1/2 top-2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-neutral-900"
          />
        </div>
      )}
    </div>
  );
}

const MODES: { key: PreviewMode; label: string; icon: LucideIcon }[] = [
  { key: 'fill', label: 'Full screen', icon: Maximize },
  { key: 'card', label: 'Card', icon: RectangleHorizontal },
  { key: 'phone', label: 'Phone', icon: Smartphone },
];

interface PreviewToolbarProps {
  mode: PreviewMode;
  checker: boolean;
  onChange: (next: Partial<{ mode: PreviewMode; checker: boolean }>) => void;
}

export function PreviewToolbar({ mode, checker, onChange }: PreviewToolbarProps) {
  const btn = (active: boolean) =>
    `flex h-11 w-11 items-center justify-center rounded-lg transition-colors md:h-9 md:w-9 ${
      active ? 'bg-ink text-paper' : 'text-ink/75 hover:bg-ink/10 hover:text-ink'
    }`;
  return (
    <div
      role="group"
      aria-label="Preview"
      className="flex items-center gap-0.5 rounded-xl border border-ink/15 bg-paper/55 p-1 shadow-lg backdrop-blur-xl"
    >
      {MODES.map(({ key, label, icon: Icon }) => (
        <button
          key={key}
          type="button"
          aria-pressed={mode === key}
          aria-label={`Preview: ${label}`}
          title={`${label} (P cycles)`}
          onClick={() => onChange({ mode: key })}
          className={btn(mode === key)}
        >
          <Icon size={17} />
        </button>
      ))}
      <span aria-hidden="true" className="mx-0.5 h-6 w-px bg-ink/15" />
      <button
        type="button"
        aria-pressed={checker}
        aria-label="Show transparency"
        title="Show transparency (checkerboard)"
        onClick={() => onChange({ checker: !checker })}
        className={btn(checker)}
      >
        <Grid2x2 size={17} />
      </button>
    </div>
  );
}
