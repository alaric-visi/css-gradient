import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';

interface AppHeaderProps {
  title: string;
  /** Shorter title for narrow screens. */
  shortTitle?: string;
  /** The current gradient (CSS) for the wordmark swatch. */
  gradient: string;
  /** The gradient's colours left-to-right, for the strip under the header. */
  spectrum: string;
  onBack?: () => void;
  backLabel?: string;
  onWordmarkClick?: () => void;
  actions?: ReactNode;
}

// The strip draws itself only the first time a header appears in this visit.
let stripPlayed = false;
function markStripPlayed() {
  stripPlayed = true;
}

export function AppHeader({
  title,
  shortTitle,
  gradient,
  spectrum,
  onBack,
  backLabel = 'Back',
  onWordmarkClick,
  actions,
}: AppHeaderProps) {
  const [animateStrip] = useState(() => !stripPlayed);
  useEffect(() => {
    markStripPlayed();
  }, []);
  const wordmark = (
    <>
      <span
        aria-hidden="true"
        className="checkerboard h-6 w-6 shrink-0 overflow-hidden rounded-md shadow-sm ring-1 ring-foreground/10"
      >
        <span className="block h-full w-full" style={{ background: gradient }} />
      </span>
      <span className="truncate text-[1.0625rem] font-semibold leading-none tracking-[-0.01em]">
        {shortTitle ? (
          <>
            <span className="sm:hidden">{shortTitle}</span>
            <span className="max-sm:hidden">{title}</span>
          </>
        ) : (
          title
        )}
      </span>
    </>
  );

  return (
    <header className="sticky top-0 z-50 shrink-0 bg-background">
      <div className="flex items-center justify-between gap-3 px-3 py-2 md:px-5">
        <div className="flex min-w-0 items-center gap-1.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={backLabel}
              title={backLabel}
              className="header-btn"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <h1 className="flex min-w-0 items-center">
            {onWordmarkClick ? (
              <button
                type="button"
                onClick={onWordmarkClick}
                className="flex min-h-9 min-w-0 items-center gap-2.5 rounded-lg px-1.5 transition-colors hover:bg-muted"
                title="About this app"
              >
                {wordmark}
              </button>
            ) : (
              <span className="flex min-w-0 items-center gap-2.5 px-1.5">{wordmark}</span>
            )}
          </h1>
        </div>
        <div className="flex items-center gap-0.5 md:gap-1">
          {actions}
          <ThemeToggle />
        </div>
      </div>
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[3px] bg-border">
        <div
          className={`h-full w-full ${animateStrip ? 'spectrum-strip' : ''}`}
          style={{ background: spectrum }}
        />
      </div>
    </header>
  );
}
