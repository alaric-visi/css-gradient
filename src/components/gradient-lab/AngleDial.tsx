import { type KeyboardEvent, type PointerEvent } from 'react';
import { normaliseAngle } from '../../lib/gradient-lab/model';
import { NumberField } from './NumberField';

interface AngleDialProps {
  label: string;
  angle: number;
  onChange: (angle: number) => void;
}

/** Drag round the dial (Shift snaps to 15°), use arrow keys, or type a value. */
export function AngleDial({ label, angle, onChange }: AngleDialProps) {
  const angleFromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    // CSS angles: 0deg points up, increasing clockwise.
    const deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
    return normaliseAngle(e.shiftKey ? Math.round(deg / 15) * 15 : deg);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 15 : 1;
    const moves: Record<string, number> = {
      ArrowRight: angle + step,
      ArrowUp: angle + step,
      ArrowLeft: angle - step,
      ArrowDown: angle - step,
      PageUp: angle + 45,
      PageDown: angle - 45,
      Home: 0,
    };
    if (!(e.key in moves)) return;
    e.preventDefault();
    onChange(normaliseAngle(moves[e.key]));
  };

  const rad = (angle * Math.PI) / 180;
  const x = 28 + Math.sin(rad) * 18;
  const y = 28 - Math.cos(rad) * 18;

  return (
    <div className="flex items-end gap-3">
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={angle}
        aria-valuetext={`${angle} degrees`}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.focus();
          onChange(angleFromPointer(e));
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) onChange(angleFromPointer(e));
        }}
        className="h-14 w-14 shrink-0 cursor-pointer touch-none rounded-full"
      >
        <svg viewBox="0 0 56 56" className="h-full w-full" aria-hidden="true">
          <circle cx="28" cy="28" r="26" className="fill-ink/5 stroke-ink/25" strokeWidth="1.5" />
          {[0, 90, 180, 270].map((tick) => (
            <line
              key={tick}
              x1="28"
              y1="4"
              x2="28"
              y2="8"
              transform={`rotate(${tick} 28 28)`}
              className="stroke-ink/40"
              strokeWidth="1.5"
            />
          ))}
          <line
            x1="28"
            y1="28"
            x2={x}
            y2={y}
            className="stroke-ink"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx={x} cy={y} r="4.5" className="fill-ink" />
          <circle cx="28" cy="28" r="2" className="fill-ink/60" />
        </svg>
      </div>
      <div className="w-24">
        <NumberField
          label="Degrees"
          value={angle}
          min={0}
          max={360}
          suffix="°"
          onChange={(v) => onChange(normaliseAngle(v))}
        />
      </div>
    </div>
  );
}
