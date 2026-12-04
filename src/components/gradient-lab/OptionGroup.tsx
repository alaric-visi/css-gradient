import { useId } from 'react';

interface OptionGroupProps<T extends string> {
  label: string;
  value: T;
  options: readonly { key: T; label: string }[];
  onChange: (value: T) => void;
  /** Lay options out in a grid with this many columns instead of one row. */
  columns?: 2 | 3;
}

/** A labelled row of toggle buttons where exactly one is selected. */
export function OptionGroup<T extends string>({
  label,
  value,
  options,
  onChange,
  columns,
}: OptionGroupProps<T>) {
  const id = useId();
  return (
    <div className="control-section" role="group" aria-labelledby={id}>
      <span id={id} className="control-label">
        {label}
      </span>
      <div
        className={
          columns === 2
            ? 'grid grid-cols-2 gap-1.5'
            : columns === 3
              ? 'grid grid-cols-3 gap-1.5'
              : 'flex gap-1.5'
        }
      >
        {options.map((option) => (
          <button
            key={option.key}
            type="button"
            onClick={() => onChange(option.key)}
            aria-pressed={value === option.key}
            className="control-btn min-h-11 flex-1 px-1 py-2 md:min-h-0"
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
