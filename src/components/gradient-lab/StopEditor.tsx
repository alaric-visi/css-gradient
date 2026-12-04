import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ColourPicker } from './ColourPicker';
import { NumberField } from './NumberField';
import { clamp, toHexWithAlpha } from '../../lib/gradient-lab/colour';
import { spectrumCSS } from '../../lib/gradient-lab/css';
import {
  colourAt,
  createStop,
  largestGapMidpoint,
  MAX_STOPS,
  MIN_STOPS,
  sortStops,
  type GradientState,
} from '../../lib/gradient-lab/model';
import type { GradientAction } from '../../lib/gradient-lab/reducer';

interface StopEditorProps {
  state: GradientState;
  dispatch: (action: GradientAction) => void;
}

/** Gradient bar with draggable stops, plus an editor for the selected stop. */
export function StopEditor({ state, dispatch }: StopEditorProps) {
  const sorted = sortStops(state.stops);
  const [selectedId, setSelectedId] = useState(sorted[0].id);
  // After undo/removal the selected id may be gone; fall back to the first stop.
  const selected = state.stops.find((s) => s.id === selectedId) ?? sorted[0];
  const selectedIndex = sorted.findIndex((s) => s.id === selected.id);
  const trackRef = useRef<HTMLDivElement>(null);
  const canAdd = state.stops.length < MAX_STOPS;
  const canRemove = state.stops.length > MIN_STOPS;

  const trackBackground = spectrumCSS(state);

  const positionAt = (clientX: number) => {
    const rect = trackRef.current!.getBoundingClientRect();
    return Math.round(clamp(((clientX - rect.left) / rect.width) * 100, 0, 100));
  };

  const addStopAt = (position: number) => {
    if (!canAdd) return;
    const { colour, alpha } = colourAt(state.stops, position);
    const stop = createStop(colour, position, alpha);
    dispatch({ type: 'addStop', stop });
    setSelectedId(stop.id);
  };

  const removeStop = (id: string) => {
    if (!canRemove) return;
    const index = sorted.findIndex((s) => s.id === id);
    const neighbour = sorted[index === 0 ? 1 : index - 1];
    dispatch({ type: 'removeStop', id });
    setSelectedId(neighbour.id);
  };

  const moveStop = (id: string, position: number) =>
    dispatch({ type: 'setStopPosition', id, position });

  const onHandlePointerDown = (e: PointerEvent<HTMLButtonElement>, id: string) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus();
    setSelectedId(id);
  };

  const onHandlePointerMove = (e: PointerEvent<HTMLButtonElement>, id: string) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) moveStop(id, positionAt(e.clientX));
  };

  const onHandleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, id: string, position: number) => {
    const step = e.shiftKey ? 10 : 1;
    const moves: Record<string, number> = {
      ArrowLeft: position - step,
      ArrowDown: position - step,
      ArrowRight: position + step,
      ArrowUp: position + step,
      Home: 0,
      End: 100,
    };
    if (e.key in moves) {
      e.preventDefault();
      moveStop(id, clamp(moves[e.key], 0, 100));
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      removeStop(id);
    }
  };

  return (
    <div className="space-y-4">
      <div className="control-section">
        <div className="flex items-center justify-between">
          <span className="control-label">Colour stops</span>
          <span className="text-[10px] text-ink/65">
            {state.stops.length}/{MAX_STOPS}
          </span>
        </div>
        <div
          ref={trackRef}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget && e.button === 0) addStopAt(positionAt(e.clientX));
          }}
          title={canAdd ? 'Click to add a stop' : undefined}
          className={`checkerboard relative mx-2 h-9 touch-none rounded-lg border border-ink/25 ${
            canAdd ? 'cursor-copy' : ''
          }`}
        >
          <div
            className="pointer-events-none absolute inset-0 rounded-[inherit]"
            style={{ background: trackBackground }}
          />
          {sorted.map((stop, i) => {
            const isSelected = stop.id === selected.id;
            return (
              <button
                key={stop.id}
                type="button"
                role="slider"
                aria-label={`Stop ${i + 1}, ${toHexWithAlpha(stop.colour, stop.alpha)}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={stop.position}
                aria-valuetext={`${stop.position}%`}
                onPointerDown={(e) => onHandlePointerDown(e, stop.id)}
                onPointerMove={(e) => onHandlePointerMove(e, stop.id)}
                onKeyDown={(e) => onHandleKeyDown(e, stop.id, stop.position)}
                onFocus={() => setSelectedId(stop.id)}
                style={{ left: `${stop.position}%`, zIndex: isSelected ? 2 : 1 }}
                className="absolute top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none items-center justify-center active:cursor-grabbing md:h-10 md:w-6"
              >
                <span
                  className={`block h-8 w-4 rounded-md border-2 shadow-md transition-transform ${
                    isSelected ? 'scale-110 border-ink ring-2 ring-paper/70' : 'border-paper/90'
                  }`}
                  style={{ backgroundColor: stop.colour }}
                />
              </button>
            );
          })}
        </div>
        <p className="text-[11px] leading-snug text-ink/70">
          Click the bar to add a stop. Drag or use arrow keys to move; Delete removes.
        </p>
      </div>

      <div className="space-y-3 rounded-xl border border-ink/10 bg-ink/[0.04] p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="control-label">
            Stop {selectedIndex + 1} of {sorted.length}
          </span>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => addStopAt(largestGapMidpoint(state.stops))}
              disabled={!canAdd}
              className="icon-btn disabled:opacity-35"
              aria-label="Add stop"
              title="Add stop"
            >
              <Plus size={14} />
            </button>
            <button
              type="button"
              onClick={() => removeStop(selected.id)}
              disabled={!canRemove}
              className="icon-btn disabled:opacity-35"
              aria-label={`Remove stop ${selectedIndex + 1}`}
              title="Remove stop"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
        <ColourPicker
          key={selected.id}
          label="Colour"
          colour={selected.colour}
          alpha={selected.alpha}
          onChange={(colour) => dispatch({ type: 'setStopColour', id: selected.id, colour })}
          onRandom={() => dispatch({ type: 'randomiseStop', id: selected.id })}
        />
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            key={`pos-${selected.id}`}
            label="Position"
            value={selected.position}
            min={0}
            max={100}
            suffix="%"
            onChange={(position) => moveStop(selected.id, position)}
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`opacity-${selected.id}`} className="control-label">
              Opacity{' '}
              <span className="tabular-nums text-ink/60">{Math.round(selected.alpha * 100)}%</span>
            </label>
            <input
              id={`opacity-${selected.id}`}
              type="range"
              min={0}
              max={100}
              value={Math.round(selected.alpha * 100)}
              onChange={(e) =>
                dispatch({
                  type: 'setStopAlpha',
                  id: selected.id,
                  alpha: Number(e.target.value) / 100,
                })
              }
              className="h-11 w-full cursor-pointer md:h-8"
              style={{ accentColor: 'rgb(var(--ink))' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
