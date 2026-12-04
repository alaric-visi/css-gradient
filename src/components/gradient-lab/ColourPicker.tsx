import { useId, useState, type KeyboardEvent } from 'react';
import { Shuffle } from 'lucide-react';
import { parseHex, toHexWithAlpha } from '../../lib/gradient-lab/colour';

interface ColourPickerProps {
  label: string;
  colour: string;
  alpha: number;
  onChange: (colour: string) => void;
  onRandom: () => void;
}

const TYPING_RE = /^#?[0-9a-f]{0,8}$/i;

function digitCount(value: string) {
  return value.replace('#', '').length;
}

export function ColourPicker({ label, colour, alpha, onChange, onRandom }: ColourPickerProps) {
  const id = useId();
  // While the user is typing we keep their text locally and only commit complete colours,
  // so half-typed values like "#3A" never reach the gradient.
  const [draft, setDraft] = useState<string | null>(null);
  const committed = toHexWithAlpha(colour, alpha);
  const text = draft ?? committed;
  const invalid = draft !== null && parseHex(draft) === null;

  const commitDraft = () => {
    if (draft !== null && parseHex(draft)) onChange(draft);
    setDraft(null);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      commitDraft();
    } else if (e.key === 'Escape') {
      setDraft(null);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={`${id}-hex`} className="control-label">
        {label}
      </label>
      <div className="flex items-center gap-1.5 min-w-0">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={colour.toLowerCase()}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-11 shrink-0 cursor-pointer rounded-lg border border-ink/20 bg-transparent transition-transform duration-150 hover:scale-105 md:h-9 md:w-9"
          style={{ backgroundColor: colour }}
        />
        <div className="flex flex-1 items-center gap-1.5 min-w-0">
          <input
            id={`${id}-hex`}
            type="text"
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            maxLength={9}
            value={text.toUpperCase()}
            aria-invalid={invalid}
            onChange={(e) => {
              const value = e.target.value;
              if (!TYPING_RE.test(value)) return;
              setDraft(value);
              // Commit straight away only for full-length values; shorthand commits on blur/Enter.
              const digits = digitCount(value);
              if ((digits === 6 || digits === 8) && parseHex(value)) onChange(value);
            }}
            onBlur={commitDraft}
            onKeyDown={handleKeyDown}
            className={`min-h-11 w-full min-w-0 flex-1 rounded-md border bg-ink/5 px-1.5 py-1.5 font-mono text-xs text-ink transition-colors md:min-h-0 ${
              invalid ? 'border-red-500' : 'border-ink/15 focus:border-ink/50'
            }`}
          />
          <button
            type="button"
            onClick={onRandom}
            className="icon-btn"
            title={`Random ${label.toLowerCase()}`}
            aria-label={`Random ${label.toLowerCase()}`}
          >
            <Shuffle size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}
