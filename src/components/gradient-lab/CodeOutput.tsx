import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CodeOutputProps {
  css: string;
  onCopy: () => Promise<boolean>;
}

export function CodeOutput({ css, onCopy }: CodeOutputProps) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleCopy = async () => {
    setStatus((await onCopy()) ? 'copied' : 'failed');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus('idle'), 2000);
  };

  return (
    <div className="control-section">
      <div className="flex items-center justify-between">
        <span className="control-label">Generated CSS</span>
        <button
          type="button"
          onClick={handleCopy}
          className="control-btn min-h-11 gap-1.5 px-3 py-1.5 text-xs md:min-h-0"
        >
          {status === 'copied' ? <Check size={12} /> : <Copy size={12} />}
          {status === 'copied' ? 'Copied' : status === 'failed' ? 'Copy failed' : 'Copy'}
        </button>
      </div>
      <pre
        role="region"
        tabIndex={0}
        aria-label="Generated CSS"
        className="max-w-full overflow-x-auto rounded-lg border border-ink/10 bg-paper/40 p-3"
      >
        <code className="whitespace-pre-wrap break-all font-mono text-xs leading-relaxed text-ink/90">
          {css}
        </code>
      </pre>
    </div>
  );
}
