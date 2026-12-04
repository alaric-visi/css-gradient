import type { KeyboardEvent, PointerEvent } from 'react';
import { clamp } from '../../lib/gradient-lab/colour';
import type { Point } from '../../lib/gradient-lab/model';

interface CentreHandleProps {
  position: Point;
  onChange: (position: Point) => void;
  className?: string;
}

/** Crosshair drawn on the preview for the radial/conic centre. Drag it or use arrow keys. */
export function CentreHandle({ position, onChange, className = '' }: CentreHandleProps) {
  const fromPointer = (e: PointerEvent<HTMLButtonElement>) => {
    // Measured against the positioned preview area the handle sits in.
    const parent = (e.currentTarget.offsetParent ?? document.body).getBoundingClientRect();
    return {
      x: clamp(((e.clientX - parent.left) / parent.width) * 100, 0, 100),
      y: clamp(((e.clientY - parent.top) / parent.height) * 100, 0, 100),
    };
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const step = e.shiftKey ? 10 : 1;
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    if (!(e.key in delta)) return;
    e.preventDefault();
    const [dx, dy] = delta[e.key];
    onChange({ x: clamp(position.x + dx, 0, 100), y: clamp(position.y + dy, 0, 100) });
  };

  return (
    <button
      type="button"
      aria-label={`Gradient centre: ${position.x}% across, ${position.y}% down. Drag, or use arrow keys to move.`}
      title="Drag to move the centre"
      onKeyDown={onKeyDown}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        e.currentTarget.focus();
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) onChange(fromPointer(e));
      }}
      style={{ left: `${position.x}%`, top: `${position.y}%` }}
      className={`group absolute z-[5] flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-move touch-none items-center justify-center ${className}`}
    >
      <span className="relative block h-7 w-7 rounded-full border-2 border-ink bg-paper/30 shadow-lg ring-1 ring-paper/60 transition-transform group-hover:scale-110">
        <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink" />
      </span>
    </button>
  );
}
