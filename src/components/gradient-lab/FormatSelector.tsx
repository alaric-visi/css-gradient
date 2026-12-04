import type { ColourFormat } from '../../lib/gradient-lab/model';
import { OptionGroup } from './OptionGroup';

const FORMATS = [
  { key: 'hex', label: 'HEX' },
  { key: 'rgba', label: 'rgba()' },
  { key: 'hsla', label: 'hsla()' },
  { key: 'rgb', label: 'rgb()' },
  { key: 'hsl', label: 'hsl()' },
  { key: 'oklch', label: 'oklch()' },
] as const satisfies readonly { key: ColourFormat; label: string }[];

interface FormatSelectorProps {
  format: ColourFormat;
  onChange: (format: ColourFormat) => void;
}

export function FormatSelector({ format, onChange }: FormatSelectorProps) {
  return (
    <OptionGroup label="Format" value={format} options={FORMATS} onChange={onChange} columns={3} />
  );
}
