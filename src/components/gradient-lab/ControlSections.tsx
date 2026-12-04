import { EyeOff, Redo2, Shuffle, Undo2 } from 'lucide-react';
import { AngleDial } from './AngleDial';
import { ContrastSection } from './ContrastSection';
import { NumberField } from './NumberField';
import { OptionGroup } from './OptionGroup';
import { StopEditor } from './StopEditor';
import { Switch } from './Switch';
import { DirectionPicker } from './DirectionPicker';
import { StyleSelector } from './StyleSelector';
import { FormatSelector } from './FormatSelector';
import { CodeOutput } from './CodeOutput';
import {
  directionFromState,
  type GradientOptions,
  type GradientState,
  type Interpolation,
  type Point,
  type RadialShape,
  type RadialSize,
} from '../../lib/gradient-lab/model';
import type { GradientAction } from '../../lib/gradient-lab/reducer';

export interface ControlsProps {
  state: GradientState;
  dispatch: (action: GradientAction) => void;
  css: string;
  onCopy: () => Promise<boolean>;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onHide: () => void;
}

export function ToolbarButtons({
  dispatch,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onHide,
}: Pick<ControlsProps, 'dispatch' | 'onUndo' | 'onRedo' | 'canUndo' | 'canRedo' | 'onHide'>) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={onUndo}
        disabled={!canUndo}
        className="icon-btn disabled:opacity-35"
        aria-label="Undo"
        title="Undo (⌘/Ctrl Z)"
      >
        <Undo2 size={14} />
      </button>
      <button
        type="button"
        onClick={onRedo}
        disabled={!canRedo}
        className="icon-btn disabled:opacity-35"
        aria-label="Redo"
        title="Redo (⌘/Ctrl Shift Z)"
      >
        <Redo2 size={14} />
      </button>
      <button
        type="button"
        onClick={() => dispatch({ type: 'randomiseAll' })}
        className="icon-btn"
        aria-label="Randomise all colours"
        title="Randomise all colours (Space)"
      >
        <Shuffle size={14} />
      </button>
      <button
        type="button"
        onClick={onHide}
        className="icon-btn"
        aria-label="Hide controls"
        title="Hide controls (H)"
      >
        <EyeOff size={14} />
      </button>
    </div>
  );
}

export function ColoursSection({ state, dispatch }: Pick<ControlsProps, 'state' | 'dispatch'>) {
  return <StopEditor state={state} dispatch={dispatch} />;
}

const SHAPES = [
  { key: 'circle', label: 'Circle' },
  { key: 'ellipse', label: 'Ellipse' },
] as const satisfies readonly { key: RadialShape; label: string }[];

const SIZES = [
  { key: 'farthest-corner', label: 'Far corner' },
  { key: 'farthest-side', label: 'Far side' },
  { key: 'closest-corner', label: 'Near corner' },
  { key: 'closest-side', label: 'Near side' },
] as const satisfies readonly { key: RadialSize; label: string }[];

const BLENDS = [
  { key: 'srgb', label: 'sRGB' },
  { key: 'oklab', label: 'OKLab' },
  { key: 'oklch', label: 'OKLCH' },
] as const satisfies readonly { key: Interpolation; label: string }[];

export function StyleSection({ state, dispatch }: Pick<ControlsProps, 'state' | 'dispatch'>) {
  const setOptions = (options: Partial<GradientOptions>) =>
    dispatch({ type: 'setOptions', options });
  return (
    <div className="space-y-4">
      <StyleSelector
        style={state.style}
        onChange={(style) => dispatch({ type: 'setStyle', style })}
      />
      {state.style === 'radial' && (
        <>
          <OptionGroup
            label="Shape"
            value={state.shape}
            options={SHAPES}
            onChange={(shape) => setOptions({ shape })}
          />
          <OptionGroup
            label="Size"
            value={state.size}
            options={SIZES}
            onChange={(size) => setOptions({ size })}
            columns={2}
          />
        </>
      )}
      <Switch
        label="Repeating"
        description="Repeats the pattern when the last stop is below 100%."
        checked={state.repeating}
        onChange={(repeating) => setOptions({ repeating })}
      />
      <OptionGroup
        label="Blending"
        value={state.interpolation}
        options={BLENDS}
        onChange={(interpolation) => setOptions({ interpolation })}
      />
      <p className="-mt-2 text-[10px] text-ink/65">
        OKLab/OKLCH blend more evenly with fewer muddy midpoints. A plain fallback is added to the
        CSS.
      </p>
      {state.interpolation === 'oklch' && (
        <Switch
          label="Longer hue"
          description="Travel the long way round the colour wheel."
          checked={state.hue === 'longer'}
          onChange={(longer) => setOptions({ hue: longer ? 'longer' : 'shorter' })}
        />
      )}
    </div>
  );
}

export function DirectionSection({ state, dispatch }: Pick<ControlsProps, 'state' | 'dispatch'>) {
  const usesAngle = state.style !== 'radial';
  const usesCentre = state.style !== 'linear';
  const setCentre = (position: Point) => dispatch({ type: 'setCentre', position });
  return (
    <div className="space-y-4">
      <DirectionPicker
        direction={directionFromState(state)}
        angle={state.angle}
        onChange={(direction) => dispatch({ type: 'setDirection', direction })}
      />
      {usesAngle && (
        <AngleDial
          label={state.style === 'conic' ? 'Start angle' : 'Angle'}
          angle={state.angle}
          onChange={(angle) => dispatch({ type: 'setAngle', angle })}
        />
      )}
      {usesCentre && (
        <div className="space-y-1.5">
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label="Centre X"
              value={state.position.x}
              min={0}
              max={100}
              suffix="%"
              onChange={(x) => setCentre({ ...state.position, x })}
            />
            <NumberField
              label="Centre Y"
              value={state.position.y}
              min={0}
              max={100}
              suffix="%"
              onChange={(y) => setCentre({ ...state.position, y })}
            />
          </div>
          <p className="text-[10px] text-ink/65">
            Or drag the crosshair on the preview. On a phone, hide the controls to reach it.
          </p>
        </div>
      )}
    </div>
  );
}

export function CodeSection({
  state,
  dispatch,
  css,
  onCopy,
}: Pick<ControlsProps, 'state' | 'dispatch' | 'css' | 'onCopy'>) {
  return (
    <div className="space-y-4">
      <FormatSelector
        format={state.format}
        onChange={(format) => dispatch({ type: 'setFormat', format })}
      />
      <CodeOutput css={css} onCopy={onCopy} />
      <ContrastSection state={state} />
    </div>
  );
}

export function DesktopControls(props: ControlsProps) {
  return (
    <section
      aria-label="Gradient controls"
      className="scrollbar-custom max-h-full w-[340px] shrink-0 space-y-5 overflow-y-auto rounded-2xl border border-ink/15 bg-paper/45 p-5 shadow-2xl backdrop-blur-xl"
    >
      <div className="flex items-center justify-between border-b border-ink/10 pb-3">
        <h2 className="text-base font-semibold">Gradient</h2>
        <ToolbarButtons {...props} />
      </div>
      <ColoursSection {...props} />
      <div className="border-t border-ink/10 pt-4">
        <StyleSection {...props} />
      </div>
      <div className="border-t border-ink/10 pt-4">
        <DirectionSection {...props} />
      </div>
      <div className="border-t border-ink/10 pt-4">
        <CodeSection {...props} />
      </div>
      <p className="text-[11px] text-ink/65">
        Press <kbd className="rounded border border-ink/20 px-1 font-mono">?</kbd> for keyboard
        shortcuts
      </p>
    </section>
  );
}
