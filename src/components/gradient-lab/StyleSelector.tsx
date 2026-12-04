import type { GradientStyle } from '../../lib/gradient-lab/model';
import { OptionGroup } from './OptionGroup';

const STYLES = [
  { key: 'linear', label: 'Linear' },
  { key: 'radial', label: 'Radial' },
  { key: 'conic', label: 'Conic' },
] as const satisfies readonly { key: GradientStyle; label: string }[];

interface StyleSelectorProps {
  style: GradientStyle;
  onChange: (style: GradientStyle) => void;
}

export function StyleSelector({ style, onChange }: StyleSelectorProps) {
  return <OptionGroup label="Style" value={style} options={STYLES} onChange={onChange} />;
}
