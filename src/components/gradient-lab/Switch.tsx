interface SwitchProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function Switch({ label, description, checked, onChange }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-11 w-full items-center justify-between gap-3 text-left md:min-h-0"
    >
      <span>
        <span className="control-label">{label}</span>
        {description && <span className="mt-0.5 block text-[10px] text-ink/65">{description}</span>}
      </span>
      <span
        className={`relative h-5 w-9 shrink-0 rounded-full border transition-colors ${
          checked ? 'border-ink bg-ink' : 'border-ink/30 bg-ink/10'
        }`}
      >
        <span
          className={`absolute top-0.5 h-3.5 w-3.5 rounded-full transition-all ${
            checked ? 'left-[18px] bg-paper' : 'left-0.5 bg-ink/70'
          }`}
        />
      </span>
    </button>
  );
}
