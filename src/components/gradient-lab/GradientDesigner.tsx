import { useState } from 'react';
import {
  Download,
  Keyboard,
  LayoutTemplate,
  Library,
  Link2,
  SlidersHorizontal,
} from 'lucide-react';
import GradientShowcase from './GradientShowcase';
import { AboutDialog } from './AboutDialog';
import { AppHeader } from './AppHeader';
import { CentreHandle } from './CentreHandle';
import { PreviewStage, PreviewToolbar } from './PreviewStage';
import { DesktopControls, type ControlsProps } from './ControlSections';
import { MobileControls } from './MobileControls';
import { ExportDialog } from './ExportDialog';
import { LibraryDialog } from './LibraryDialog';
import { ShortcutsDialog } from './ShortcutsDialog';
import { Toast } from './Toast';
import { useToast } from '../../hooks/useToast';
import { useGradientState } from '../../hooks/useGradientState';
import { useLiveFavicon } from '../../hooks/useLiveFavicon';
import { useIsDark } from '../../hooks/useIsDark';
import { usePreviewMode } from '../../hooks/usePreviewMode';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { copyText } from '../../lib/clipboard';
import { pickPanelTone } from '../../lib/gradient-lab/contrast';
import { generateFullCSS, generateGradientCSS, spectrumCSS } from '../../lib/gradient-lab/css';

const GradientDesigner = () => {
  const { state, dispatch, undo, redo, canUndo, canRedo } = useGradientState();
  const [view, setView] = useState<'designer' | 'showcase'>('designer');
  const [panelHidden, setPanelHidden] = useState(false);
  const [dialog, setDialog] = useState<'shortcuts' | 'export' | 'library' | 'about' | null>(null);
  const closeDialog = () => setDialog(null);
  const { message, showToast } = useToast();

  const gradientCSS = generateGradientCSS(state);
  const fullCSS = generateFullCSS(state);
  const preview = usePreviewMode();
  const isDark = useIsDark();
  // On the full-screen preview the panel sits on the gradient; otherwise on the neutral bench.
  const tone = preview.mode === 'fill' ? pickPanelTone(state.stops) : isDark ? 'dark' : 'light';
  useLiveFavicon(state);

  const copyCss = async () => {
    const ok = await copyText(fullCSS);
    showToast(
      ok ? 'CSS copied to clipboard' : 'Couldn’t copy. Select the code and copy it manually.',
    );
    return ok;
  };

  const shareLink = async () => {
    const ok = await copyText(window.location.href);
    showToast(
      ok
        ? 'Link copied. Anyone with it sees this gradient.'
        : 'Couldn’t copy. Copy the address bar instead.',
    );
  };

  const togglePanel = () => setPanelHidden((hidden) => !hidden);
  const rotate = (e: KeyboardEvent, direction: 1 | -1) =>
    dispatch({ type: 'setAngle', angle: state.angle + direction * (e.shiftKey ? 1 : 15) });

  useKeyboardShortcuts(
    [
      { key: ' ', handler: () => dispatch({ type: 'randomiseAll' }) },
      { key: 'c', handler: () => void copyCss() },
      { key: 'arrowleft', anyShift: true, handler: (e) => rotate(e, -1) },
      { key: 'arrowright', anyShift: true, handler: (e) => rotate(e, 1) },
      { key: '1', handler: () => dispatch({ type: 'setStyle', style: 'linear' }) },
      { key: '2', handler: () => dispatch({ type: 'setStyle', style: 'radial' }) },
      { key: '3', handler: () => dispatch({ type: 'setStyle', style: 'conic' }) },
      { key: 'h', handler: togglePanel },
      { key: 's', handler: () => setView('showcase') },
      { key: 'e', handler: () => setDialog('export') },
      { key: 'l', handler: () => setDialog('library') },
      { key: 'p', handler: preview.cycle },
      { key: 'z', mod: true, handler: undo },
      { key: 'z', mod: true, shift: true, handler: redo },
      { key: 'y', mod: true, handler: redo },
      { key: '?', anyShift: true, handler: () => setDialog('shortcuts') },
    ],
    view === 'designer',
  );

  if (view === 'showcase') {
    return (
      <GradientShowcase state={state} dispatch={dispatch} onBack={() => setView('designer')} />
    );
  }

  const controlsProps: ControlsProps = {
    state,
    dispatch,
    css: fullCSS,
    onCopy: copyCss,
    onUndo: undo,
    onRedo: redo,
    canUndo,
    canRedo,
    onHide: () => setPanelHidden(true),
  };

  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden bg-background text-foreground">
      <AppHeader
        title="CSS Gradient Lab"
        shortTitle="Gradient Lab"
        gradient={gradientCSS}
        spectrum={spectrumCSS(state)}
        onWordmarkClick={() => setDialog('about')}
        actions={
          <>
            <button
              type="button"
              onClick={() => setDialog('shortcuts')}
              className="header-btn hidden lg:inline-flex"
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
            >
              <Keyboard size={17} />
            </button>
            {(
              [
                ['library', 'Library', Library, 'Library (L)'],
                ['export', 'Export', Download, 'Export (E)'],
              ] as const
            ).map(([key, label, Icon, title]) => (
              <button
                key={key}
                type="button"
                onClick={() => setDialog(key)}
                className="header-btn"
                title={title}
              >
                <Icon size={17} aria-hidden="true" />
                <span className="sr-only md:not-sr-only">{label}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={shareLink}
              className="header-btn"
              title="Copy a link to this gradient"
            >
              <Link2 size={17} aria-hidden="true" />
              <span className="sr-only md:not-sr-only">Share</span>
            </button>
            <button
              type="button"
              onClick={() => setView('showcase')}
              className="header-btn"
              title="Showcase (S)"
            >
              <LayoutTemplate size={17} aria-hidden="true" />
              <span className="sr-only md:not-sr-only">Showcase</span>
            </button>
          </>
        }
      />

      <main
        className={`tone-${tone} relative w-full flex-1 overflow-hidden text-ink ${
          preview.mode === 'fill' ? '' : 'bg-muted'
        }`}
      >
        <PreviewStage
          mode={preview.mode}
          checker={preview.checker}
          gradient={gradientCSS}
          panelVisible={!panelHidden}
          overlay={
            state.style !== 'linear' && (
              <CentreHandle
                position={state.position}
                onChange={(position) => dispatch({ type: 'setCentre', position })}
                // With the controls hidden the desktop preview stays clean; on mobile the sheet
                // covers the middle of the screen, so hiding it is how you reach the crosshair.
                className={panelHidden ? 'md:hidden' : ''}
              />
            )
          }
        />
        {panelHidden ? (
          <button
            type="button"
            onClick={() => setPanelHidden(false)}
            className="primary-btn absolute bottom-4 left-1/2 z-10 -translate-x-1/2 md:bottom-auto md:left-8 md:top-8 md:translate-x-0"
          >
            <SlidersHorizontal size={14} />
            Show controls
            <kbd className="hidden rounded border border-paper/30 px-1 font-mono text-xs md:inline">
              H
            </kbd>
          </button>
        ) : (
          <>
            <div className="absolute bottom-8 left-8 top-8 z-10 hidden min-h-0 flex-col md:flex">
              <DesktopControls {...controlsProps} />
            </div>
            <div className="absolute inset-x-0 bottom-0 z-10 p-3 md:hidden">
              <MobileControls {...controlsProps} />
            </div>
            <div className="absolute right-3 top-3 z-10 md:bottom-8 md:right-8 md:top-auto">
              <PreviewToolbar
                mode={preview.mode}
                checker={preview.checker}
                onChange={preview.update}
              />
            </div>
          </>
        )}
      </main>

      <ShortcutsDialog open={dialog === 'shortcuts'} onClose={closeDialog} />
      <AboutDialog open={dialog === 'about'} onClose={closeDialog} />
      <ExportDialog
        open={dialog === 'export'}
        onClose={closeDialog}
        state={state}
        notify={showToast}
      />
      <LibraryDialog
        open={dialog === 'library'}
        onClose={closeDialog}
        state={state}
        onLoad={(next, message) => {
          dispatch({ type: 'replace', state: next });
          showToast(message);
        }}
      />
      <Toast message={message} />
    </div>
  );
};

export default GradientDesigner;
