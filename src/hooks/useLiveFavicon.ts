import { useEffect } from 'react';
import type { GradientState } from '../lib/gradient-lab/model';
import { paintGradient } from '../lib/gradient-lab/render';

/** Keeps the browser-tab icon showing the current gradient. */
export function useLiveFavicon(state: GradientState) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const link = document.getElementById('favicon') as HTMLLinkElement | null;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 64;
      const ctx = canvas.getContext('2d');
      if (!link || !ctx) return;
      ctx.beginPath();
      ctx.roundRect(0, 0, 64, 64, 16);
      ctx.clip();
      paintGradient(ctx, state, 64, 64);
      link.type = 'image/png';
      link.href = canvas.toDataURL('image/png');
    }, 200);
    return () => window.clearTimeout(timer);
  }, [state]);
}
