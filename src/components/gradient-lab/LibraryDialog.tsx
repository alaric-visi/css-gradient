import { useEffect, useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { Modal } from './Modal';
import { Tabs } from './Tabs';
import { useLibrary } from '../../hooks/useLibrary';
import { generateGradientCSS } from '../../lib/gradient-lab/css';
import { deserialiseState, type GradientState } from '../../lib/gradient-lab/model';
import { parseGradientCss } from '../../lib/gradient-lab/parse';
import { PRESETS } from '../../lib/gradient-lab/presets';
import { resolveCssColour } from '../../lib/resolveCssColour';

type LibraryTab = 'presets' | 'saved' | 'import';

const TABS: { key: LibraryTab; label: string }[] = [
  { key: 'presets', label: 'Presets' },
  { key: 'saved', label: 'Saved' },
  { key: 'import', label: 'Import CSS' },
];

interface LibraryDialogProps {
  open: boolean;
  onClose: () => void;
  state: GradientState;
  onLoad: (state: GradientState, message: string) => void;
}

function Swatch({ state, className = '' }: { state: GradientState; className?: string }) {
  return (
    <span
      className={`checkerboard block overflow-hidden rounded-lg border border-border ${className}`}
    >
      <span className="block h-full w-full" style={{ background: generateGradientCSS(state) }} />
    </span>
  );
}

export function LibraryDialog({ open, onClose, state, onLoad }: LibraryDialogProps) {
  const [tab, setTab] = useState<LibraryTab>('presets');
  const library = useLibrary();
  const [name, setName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [css, setCss] = useState('');
  const [importResult, setImportResult] = useState<{ error?: string; warnings?: string[] } | null>(
    null,
  );

  // Delete needs a second click within a few seconds.
  useEffect(() => {
    if (!confirmDelete) return;
    const t = window.setTimeout(() => setConfirmDelete(null), 4000);
    return () => window.clearTimeout(t);
  }, [confirmDelete]);

  const save = (e: FormEvent) => {
    e.preventDefault();
    library.save(name, state);
    setName('');
  };

  const runImport = (e: FormEvent) => {
    e.preventDefault();
    const result = parseGradientCss(css, resolveCssColour);
    if (!result.ok) {
      setImportResult({ error: result.error });
      return;
    }
    onLoad(result.state, 'Gradient imported');
    if (result.warnings.length) setImportResult({ warnings: result.warnings });
    else {
      setImportResult(null);
      setCss('');
      onClose();
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Library" wide>
      <Tabs label="Library sections" tabs={TABS} value={tab} onChange={setTab}>
        {tab === 'presets' && (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {PRESETS.map((preset) => (
              <li key={preset.name}>
                <button
                  type="button"
                  onClick={() => {
                    onLoad(preset.state, `Loaded “${preset.name}”`);
                    onClose();
                  }}
                  className="group w-full rounded-xl p-1 text-left"
                >
                  <Swatch
                    state={preset.state}
                    className="aspect-[4/3] transition-transform group-hover:scale-[1.03]"
                  />
                  <span className="mt-1.5 block text-sm font-medium">{preset.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {tab === 'saved' && (
          <div className="space-y-5">
            <form onSubmit={save} className="flex flex-wrap items-end gap-2">
              <div className="flex min-w-48 flex-1 flex-col gap-1.5">
                <label htmlFor="save-name" className="text-sm font-medium">
                  Save the current gradient
                </label>
                <input
                  id="save-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Name (optional)"
                  maxLength={60}
                  className="min-h-10 rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
              <Swatch state={state} className="h-10 w-16" />
              <button type="submit" className="btn btn-primary">
                Save
              </button>
            </form>
            {!library.persisted && (
              <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                Your browser blocked saving (storage may be full or disabled). Saved gradients will
                be lost when you leave.
              </p>
            )}
            {library.items.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                Nothing saved yet. Saved gradients stay in this browser.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {library.items.map((item) => {
                  const saved = deserialiseState(item.state);
                  if (!saved) return null;
                  return (
                    <li key={item.id} className="flex items-center gap-3 py-2.5">
                      <Swatch state={saved} className="h-10 w-16 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.savedAt ? new Date(item.savedAt).toLocaleString() : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => {
                          onLoad(saved, `Loaded “${item.name}”`);
                          onClose();
                        }}
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        className={`btn ${confirmDelete === item.id ? 'border-red-500 text-red-600 dark:text-red-400' : ''}`}
                        aria-label={
                          confirmDelete === item.id
                            ? `Confirm deleting ${item.name}`
                            : `Delete ${item.name}`
                        }
                        onClick={() => {
                          if (confirmDelete === item.id) {
                            library.remove(item.id);
                            setConfirmDelete(null);
                          } else setConfirmDelete(item.id);
                        }}
                      >
                        <Trash2 size={14} />
                        {confirmDelete === item.id && 'Delete?'}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {tab === 'import' && (
          <form onSubmit={runImport} className="space-y-3">
            <label htmlFor="import-css" className="block text-sm text-muted-foreground">
              Paste a CSS gradient, e.g.{' '}
              <code className="font-mono text-xs">background: linear-gradient(…);</code>
            </label>
            <textarea
              id="import-css"
              value={css}
              onChange={(e) => {
                setCss(e.target.value);
                setImportResult(null);
              }}
              rows={5}
              spellCheck={false}
              className="w-full rounded-lg border border-border bg-background p-3 font-mono text-xs"
              placeholder="linear-gradient(90deg, #ff7e5f, #feb47b)"
            />
            {importResult?.error && (
              <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                {importResult.error}
              </p>
            )}
            {importResult?.warnings && (
              <div role="status" className="rounded-lg border border-border bg-muted p-3 text-sm">
                <p className="font-medium">Imported, with a few notes:</p>
                <ul className="mt-1 list-disc pl-5 text-muted-foreground">
                  {importResult.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
            <button type="submit" className="btn btn-primary" disabled={!css.trim()}>
              Import
            </button>
          </form>
        )}
      </Tabs>
    </Modal>
  );
}
