import { useId, useState } from 'react';

interface NumberFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix?: string;
  onChange: (value: number) => void;
}

/**
 * Numeric input that lets you clear and retype freely: the text is kept locally
 * and only valid in-range numbers are committed.
 */
export function NumberField({ label, value, min, max, suffix, onChange }: NumberFieldProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const parse = (text: string) => {
    const n = Number(text);
    return text.trim() !== '' && Number.isFinite(n) && n >= min && n <= max ? n : null;
  };
  const invalid = draft !== null && parse(draft) === null;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="control-label">
        {label}
      </label>
      <div className="flex items-center gap-1.5">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          value={draft ?? String(value)}
          aria-invalid={invalid}
          onChange={(e) => {
            setDraft(e.target.value);
            const n = parse(e.target.value);
            if (n !== null) onChange(n);
          }}
          onBlur={() => setDraft(null)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === 'Escape') setDraft(null);
          }}
          className={`field-input ${invalid ? 'border-red-500' : ''}`}
        />
        {suffix && <span className="text-xs text-ink/70">{suffix}</span>}
      </div>
    </div>
  );
}
