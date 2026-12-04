import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download } from 'lucide-react';
import { Modal } from './Modal';
import { NumberField } from './NumberField';
import { Tabs } from './Tabs';
import { copyText } from '../../lib/clipboard';
import { downloadBlob, downloadText } from '../../lib/download';
import { EXPORT_FILENAMES, exportText, type TextExport } from '../../lib/gradient-lab/export';
import type { GradientState } from '../../lib/gradient-lab/model';
import { gradientToSvg, paintGradient } from '../../lib/gradient-lab/render';

type ExportTab = TextExport | 'svg' | 'png';

const TABS: { key: ExportTab; label: string }[] = [
  { key: 'css', label: 'CSS' },
  { key: 'variables', label: 'CSS variables' },
  { key: 'tailwind', label: 'Tailwind' },
  { key: 'scss', label: 'SCSS' },
  { key: 'json', label: 'JSON' },
  { key: 'svg', label: 'SVG' },
  { key: 'png', label: 'PNG' },
];

const DESCRIPTIONS: Record<TextExport, string> = {
  css: 'A ready-to-use rule. The solid background-color is an average of the gradient, shown while it loads or where gradients aren’t supported.',
  variables:
    'Custom properties you can reuse anywhere. Modern syntax is wrapped in @supports so older browsers keep the fallback.',
  tailwind:
    'An arbitrary-value class, plus how to name it in your Tailwind config (v3) or CSS (v4).',
  scss: 'Variables and a mixin for Sass projects.',
  json: 'The full editor state. Paste it into another tool, or keep it as a record.',
};

const SIZES = [
  { label: 'HD', w: 1920, h: 1080 },
  { label: '4K', w: 3840, h: 2160 },
  { label: 'Square', w: 1080, h: 1080 },
  { label: 'Phone', w: 1080, h: 1920 },
  { label: 'OG image', w: 1200, h: 630 },
];
const MAX_SIZE = 8192;

interface ExportDialogProps {
  open: boolean;
  onClose: () => void;
  state: GradientState;
  notify: (message: string) => void;
}

export function ExportDialog({ open, onClose, state, notify }: ExportDialogProps) {
  const [tab, setTab] = useState<ExportTab>('css');
  const [size, setSize] = useState({ w: 1920, h: 1080 });
  const previewRef = useRef<HTMLCanvasElement>(null);
  const isImage = tab === 'svg' || tab === 'png';
  const text = useMemo(() => (isImage ? '' : exportText(tab, state)), [tab, state, isImage]);
  const svg = useMemo(
    () => (tab === 'svg' ? gradientToSvg(state, size.w, size.h) : null),
    [tab, state, size],
  );

  // Small canvas preview drawn with the same renderer as the PNG download.
  useEffect(() => {
    if (tab !== 'png' || !open) return;
    const canvas = previewRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const scale = Math.min(1, 640 / size.w, 360 / size.h);
    canvas.width = Math.max(1, Math.round(size.w * scale));
    canvas.height = Math.max(1, Math.round(size.h * scale));
    paintGradient(ctx, state, canvas.width, canvas.height);
  }, [tab, open, state, size]);

  const copy = async (value: string, what: string) => {
    notify(
      (await copyText(value))
        ? `${what} copied to clipboard`
        : 'Couldn’t copy. Select the text and copy it manually.',
    );
  };

  const downloadPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = size.w;
    canvas.height = size.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return notify('Your browser couldn’t create the image.');
    paintGradient(ctx, state, size.w, size.h);
    canvas.toBlob((blob) => {
      if (!blob) return notify('Your browser couldn’t create the image.');
      downloadBlob(blob, `gradient-${size.w}x${size.h}.png`);
      notify('PNG downloaded');
    }, 'image/png');
  };

  const sizeControls = (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {SIZES.map((s) => (
          <button
            key={s.label}
            type="button"
            aria-pressed={size.w === s.w && size.h === s.h}
            onClick={() => setSize({ w: s.w, h: s.h })}
            className={`btn ${size.w === s.w && size.h === s.h ? 'btn-primary' : ''}`}
          >
            {s.label}{' '}
            <span className="text-xs tabular-nums opacity-70">
              {s.w}×{s.h}
            </span>
          </button>
        ))}
      </div>
      <div className="grid max-w-xs grid-cols-2 gap-3">
        <NumberField
          label="Width"
          value={size.w}
          min={1}
          max={MAX_SIZE}
          suffix="px"
          onChange={(w) => setSize((s) => ({ ...s, w: Math.round(w) }))}
        />
        <NumberField
          label="Height"
          value={size.h}
          min={1}
          max={MAX_SIZE}
          suffix="px"
          onChange={(h) => setSize((s) => ({ ...s, h: Math.round(h) }))}
        />
      </div>
    </div>
  );

  return (
    <Modal open={open} onClose={onClose} title="Export" wide>
      <Tabs label="Export format" tabs={TABS} value={tab} onChange={setTab}>
        {!isImage && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">{DESCRIPTIONS[tab]}</p>
            <pre
              role="region"
              tabIndex={0}
              aria-label="Exported code"
              className="max-h-72 overflow-auto rounded-lg border border-border bg-muted p-4 font-mono text-xs leading-relaxed"
            >
              <code>{text}</code>
            </pre>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary" onClick={() => copy(text, 'Code')}>
                <Copy size={14} /> Copy
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => downloadText(text, EXPORT_FILENAMES[tab])}
              >
                <Download size={14} /> Download {EXPORT_FILENAMES[tab]}
              </button>
            </div>
          </div>
        )}

        {tab === 'svg' && (
          <div className="space-y-4">
            {svg ? (
              <>
                <p className="text-sm text-muted-foreground">
                  A scalable vector image. Non-sRGB blending is reproduced with extra colour stops.
                </p>
                {sizeControls}
                <div className="checkerboard overflow-hidden rounded-lg border border-border">
                  <img
                    src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
                    alt="SVG export preview"
                    className="block max-h-72 w-full object-contain"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() =>
                      downloadText(svg, `gradient-${size.w}x${size.h}.svg`, 'image/svg+xml')
                    }
                  >
                    <Download size={14} /> Download SVG
                  </button>
                  <button type="button" className="btn" onClick={() => copy(svg, 'SVG')}>
                    <Copy size={14} /> Copy markup
                  </button>
                </div>
              </>
            ) : (
              <p className="rounded-lg border border-border bg-muted p-4 text-sm">
                SVG has no conic gradients, so conic gradients can’t be exported as SVG. Use{' '}
                <button
                  type="button"
                  className="font-semibold underline"
                  onClick={() => setTab('png')}
                >
                  PNG
                </button>{' '}
                instead.
              </p>
            )}
          </div>
        )}

        {tab === 'png' && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              A bitmap image, e.g. for wallpapers, social images or design tools.
            </p>
            {sizeControls}
            <div
              role="img"
              aria-label={`PNG export preview, ${size.w} by ${size.h} pixels`}
              className="checkerboard flex justify-center overflow-hidden rounded-lg border border-border"
            >
              <canvas ref={previewRef} aria-hidden="true" className="block max-h-72 max-w-full" />
            </div>
            <button type="button" className="btn btn-primary" onClick={downloadPng}>
              <Download size={14} /> Download PNG ({size.w}×{size.h})
            </button>
          </div>
        )}
      </Tabs>
    </Modal>
  );
}
