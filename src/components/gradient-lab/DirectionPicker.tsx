import { useId } from 'react';
import {
  ArrowDown,
  ArrowDownLeft,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpLeft,
  ArrowUpRight,
  type LucideIcon,
} from 'lucide-react';
import type { Direction } from '../../lib/gradient-lab/model';

interface DirectionPickerProps {
  /** The matching preset, or null when the angle/centre is custom. */
  direction: Direction | null;
  /** Current angle in degrees, shown next to the label. */
  angle: number;
  onChange: (direction: Direction) => void;
}

const NAMES: Record<Direction, string> = {
  N: 'Top',
  NE: 'Top right',
  E: 'Right',
  SE: 'Bottom right',
  S: 'Bottom',
  SW: 'Bottom left',
  W: 'Left',
  NW: 'Top left',
};

// 3×3 grid, reading order; null is the empty centre cell.
const GRID: ({ key: Direction; icon: LucideIcon } | null)[] = [
  { key: 'NW', icon: ArrowUpLeft },
  { key: 'N', icon: ArrowUp },
  { key: 'NE', icon: ArrowUpRight },
  { key: 'W', icon: ArrowLeft },
  null,
  { key: 'E', icon: ArrowRight },
  { key: 'SW', icon: ArrowDownLeft },
  { key: 'S', icon: ArrowDown },
  { key: 'SE', icon: ArrowDownRight },
];

export function DirectionPicker({ direction, angle, onChange }: DirectionPickerProps) {
  const labelId = useId();
  return (
    <div className="control-section" role="group" aria-labelledby={labelId}>
      <div className="flex items-baseline justify-between">
        <span id={labelId} className="control-label">
          Direction
        </span>
        <span className="text-xs tabular-nums text-ink/65">{angle}°</span>
      </div>
      <div className="grid grid-cols-3 gap-1 w-fit">
        {GRID.map((cell, i) =>
          cell ? (
            <button
              key={cell.key}
              type="button"
              onClick={() => onChange(cell.key)}
              aria-label={NAMES[cell.key]}
              aria-pressed={direction === cell.key}
              title={NAMES[cell.key]}
              className="control-btn h-11 w-11 md:h-8 md:w-8"
            >
              <cell.icon size={16} />
            </button>
          ) : (
            <div
              key={`centre-${i}`}
              aria-hidden="true"
              className="h-11 w-11 rounded-md border border-ink/10 bg-ink/5 md:h-8 md:w-8"
            />
          ),
        )}
      </div>
    </div>
  );
}
