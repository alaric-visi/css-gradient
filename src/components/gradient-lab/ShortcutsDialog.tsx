import { Modal } from './Modal';

const SHORTCUTS: { keys: string[]; label: string }[] = [
  { keys: ['Space'], label: 'Randomise all colours' },
  { keys: ['C'], label: 'Copy CSS' },
  { keys: ['←', '→'], label: 'Rotate 15° (hold Shift for 1°)' },
  { keys: ['1', '2', '3'], label: 'Linear / radial / conic' },
  { keys: ['H'], label: 'Hide or show the controls' },
  { keys: ['P'], label: 'Switch preview: full screen, card, phone' },
  { keys: ['L'], label: 'Open the library' },
  { keys: ['E'], label: 'Export' },
  { keys: ['S'], label: 'Open the showcase' },
  { keys: ['⌘/Ctrl', 'Z'], label: 'Undo' },
  { keys: ['⌘/Ctrl', 'Shift', 'Z'], label: 'Redo' },
  { keys: ['?'], label: 'Show this list' },
];

interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

export function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
  return (
    <Modal open={open} onClose={onClose} title="Keyboard shortcuts">
      <dl className="divide-y divide-border">
        {SHORTCUTS.map((s) => (
          <div key={s.label} className="flex items-center justify-between gap-4 py-2.5 text-sm">
            <dt className="text-muted-foreground">{s.label}</dt>
            <dd className="flex shrink-0 gap-1">
              {s.keys.map((k) => (
                <kbd
                  key={k}
                  className="min-w-6 rounded border border-border bg-muted px-1.5 py-0.5 text-center font-mono text-xs"
                >
                  {k}
                </kbd>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
