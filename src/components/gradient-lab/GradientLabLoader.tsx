import React, { useEffect, useRef } from 'react';

export const GradientLabLoader: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const buf = document.createElement('canvas');
    const bctx = buf.getContext('2d');
    if (!bctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let W = 0,
      H = 0,
      dpr = 1;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas!.getBoundingClientRect();
      W = Math.round(r.width * dpr);
      H = Math.round(r.height * dpr);
      canvas!.width = buf.width = W;
      canvas!.height = buf.height = H;
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    // ---------- Colour solid (HSL spindle) ----------
    const TAU = Math.PI * 2;
    const L_MIN = 0.14,
      L_MAX = 0.94;
    const point = (hue: number, light: number, sat: number) => {
      const r = Math.sin(Math.PI * light) * sat;
      const a = hue * TAU;
      return { p: [r * Math.cos(a), (light - 0.5) * 2, r * Math.sin(a)], h: hue, l: light, s: sat };
    };

    type SolidPoint = ReturnType<typeof point>;
    const lines: { pts: SolidPoint[]; w: number; dim?: boolean }[] = [];
    for (const l of [0.2, 0.35, 0.5, 0.65, 0.8]) {
      const pts = [];
      for (let k = 0; k <= 72; k++) pts.push(point(k / 72, l, 1));
      lines.push({ pts, w: l === 0.5 ? 2.2 : 1.4 });
    }
    for (let k = 0; k < 12; k++) {
      const pts = [];
      for (let j = 0; j <= 30; j++) pts.push(point(k / 12, j / 30, 1));
      lines.push({ pts, w: 1.3 });
    }
    for (let k = 0; k < 12; k++) {
      const pts = [];
      for (let j = 0; j <= 10; j++) pts.push(point(k / 12, 0.5, j / 10));
      lines.push({ pts, w: 0.9, dim: true });
    }
    {
      const pts = [];
      for (let j = 0; j <= 20; j++) pts.push(point(0, j / 20, 0));
      lines.push({ pts, w: 1.1, dim: true });
    }

    const colourOf = (q: SolidPoint, hueShift: number, a: number) => {
      const light = L_MIN + (L_MAX - L_MIN) * q.l;
      return `hsla(${((q.h + hueShift) % 1) * 360}, ${Math.round(q.s * 100)}%, ${Math.round(light * 100)}%, ${a})`;
    };

    function project(p: number[], rotY: number, tilt: number, jitter: number, bob: number) {
      let [x, y] = p;
      const z = p[2];
      y += bob;
      if (jitter) {
        x += (Math.random() - 0.5) * jitter;
        y += (Math.random() - 0.5) * jitter;
      }
      const cy = Math.cos(rotY),
        sy = Math.sin(rotY);
      const x1 = x * cy + z * sy,
        z1 = -x * sy + z * cy;
      const cx = Math.cos(tilt),
        sx = Math.sin(tilt);
      const y1 = y * cx - z1 * sx,
        z2 = y * sx + z1 * cx;
      const d = 4.5,
        persp = d / (d - z2);
      const scale = W * 0.3;
      return [W / 2 + x1 * scale * persp, H / 2 - y1 * scale * persp, z2];
    }

    function drawSolid(
      rotY: number,
      tilt: number,
      hueShift: number,
      ghost: string | null,
      alpha: number,
      ox: number,
      oy: number,
      jitter: number,
      bob: number,
    ) {
      for (const line of lines) {
        const P = line.pts.map((q) => project(q.p, rotY, tilt, jitter, bob));
        bctx!.lineWidth = line.w * dpr;
        for (let i = 0; i < P.length - 1; i++) {
          const z = (P[i][2] + P[i + 1][2]) / 2;
          const depth = 0.3 + 0.7 * Math.min(1, Math.max(0, (z + 1) / 2));
          const a = alpha * depth * (line.dim ? 0.55 : 1);
          const x0 = P[i][0] + ox,
            y0 = P[i][1] + oy,
            x1 = P[i + 1][0] + ox,
            y1 = P[i + 1][1] + oy;
          if (ghost) {
            bctx!.strokeStyle = ghost;
            bctx!.globalAlpha = a;
          } else {
            const g = bctx!.createLinearGradient(x0, y0, x1, y1);
            g.addColorStop(0, colourOf(line.pts[i], hueShift, a));
            g.addColorStop(1, colourOf(line.pts[i + 1], hueShift, a));
            bctx!.strokeStyle = g;
            bctx!.globalAlpha = 1;
          }
          bctx!.beginPath();
          bctx!.moveTo(x0, y0);
          bctx!.lineTo(x1, y1);
          bctx!.stroke();
        }
      }
      bctx!.globalAlpha = 1;
    }

    let glitch = 0,
      glitchStrength = 0;
    let rot = 0,
      last = performance.now();
    let frozenRot: number | null = null,
      hueJump = 0;
    let animFrame: number;

    function frame(now: number) {
      if (W === 0 || H === 0) {
        resize();
        if (W === 0 || H === 0) {
          last = now;
          animFrame = requestAnimationFrame(frame);
          return;
        }
      }
      const dt = Math.min(50, now - last) / 1000;
      last = now;
      rot += dt * (reduced ? 0.35 : 1.1);

      if (!reduced && glitch <= 0 && Math.random() < 0.025) {
        glitch = 4 + Math.floor(Math.random() * 10);
        glitchStrength = 0.4 + Math.random() * 0.6;
        if (Math.random() < 0.4) frozenRot = rot + (Math.random() - 0.5) * 1.4;
        hueJump = Math.random() < 0.5 ? Math.random() : 0;
      }
      const g = glitch > 0;
      if (g) glitch--;
      else {
        frozenRot = null;
        hueJump = 0;
      }

      const t = now / 1000;
      const bob = Math.sin(t * 2.2) * 0.04;
      const rotY = frozenRot ?? rot;
      const tilt = 0.42 + Math.sin(t * 0.9) * 0.08;
      const hueShift = ((reduced ? 0 : t * 0.06) + hueJump) % 1;

      bctx!.clearRect(0, 0, W, H);
      bctx!.lineCap = 'round';
      if (g) {
        bctx!.globalCompositeOperation = 'lighter';
        const off = (4 + Math.random() * 8) * dpr * glitchStrength;
        drawSolid(rotY, tilt, hueShift, '#FF2A4A', 0.55, -off, 0, 0.03 * glitchStrength, bob);
        drawSolid(
          rotY,
          tilt,
          hueShift,
          '#2AE6FF',
          0.55,
          off,
          (Math.random() - 0.5) * 2 * dpr,
          0.03 * glitchStrength,
          bob,
        );
      }
      bctx!.globalCompositeOperation = g ? 'lighter' : 'source-over';
      drawSolid(
        rotY,
        tilt,
        hueShift,
        null,
        g ? 0.85 : 1,
        0,
        0,
        g ? 0.02 : reduced ? 0 : 0.004,
        bob,
      );
      bctx!.globalCompositeOperation = 'source-over';

      ctx!.clearRect(0, 0, W, H);
      if (g) {
        let y = 0;
        while (y < H) {
          const h = Math.min(H - y, Math.max(2, Math.floor((4 + Math.random() * 30) * dpr)));
          const shift =
            Math.random() < 0.35 ? (Math.random() - 0.5) * 40 * dpr * glitchStrength : 0;
          ctx!.drawImage(buf, 0, y, W, h, shift, y, W, h);
          y += h;
        }
        const blocks = Math.floor(Math.random() * 4);
        for (let i = 0; i < blocks; i++) {
          ctx!.fillStyle = `hsl(${Math.random() * 360}, 100%, 60%)`;
          ctx!.globalAlpha = 0.2 + Math.random() * 0.35;
          ctx!.fillRect(
            Math.random() * W,
            Math.random() * H,
            (10 + Math.random() * 60) * dpr,
            (1 + Math.random() * 3) * dpr,
          );
        }
        ctx!.globalAlpha = 1;
      } else {
        ctx!.drawImage(buf, 0, 0);
      }

      animFrame = requestAnimationFrame(frame);
    }
    animFrame = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(animFrame);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="w-full h-full flex items-center justify-center bg-[#EDEDED] dark:bg-[#141414] dark:data-[theme=light]:bg-[#141414] data-[theme=dark]:bg-[#141414]">
      <style
        dangerouslySetInnerHTML={{
          __html: `
        .gl-orb {
          position: relative;
          width: min(260px, 70vw);
          aspect-ratio: 1;
        }
        .gl-ring {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          transform: rotate(-90deg);
        }
        .gl-ring circle { fill: none; stroke-width: 3; }
        .gl-ring .gl-track { stroke: rgba(0, 0, 0, 0.12); }
        .dark .gl-ring .gl-track { stroke: rgba(255, 255, 255, 0.12); }
        .gl-ring .gl-arc {
          stroke: url(#ringGrad);
          stroke-linecap: round;
          stroke-dasharray: 90 400;
          animation: gl-sweep 1.6s cubic-bezier(.6,.1,.3,.9) infinite;
          transform-origin: 50% 50%;
        }
        @keyframes gl-sweep {
          0%   { stroke-dasharray: 20 400; transform: rotate(0deg); }
          50%  { stroke-dasharray: 160 400; }
          100% { stroke-dasharray: 20 400; transform: rotate(360deg); }
        }
        .gl-window {
          position: absolute;
          inset: 12px;
          border-radius: 50%;
          overflow: hidden;
          background: radial-gradient(circle at 50% 45%, #1E1E24 0%, #0A0A0A 70%);
          box-shadow: inset 0 0 40px rgba(0,0,0,.8), inset 0 0 0 1px rgba(255,255,255,.18);
        }
        .gl-window canvas { display: block; width: 100%; height: 100%; }
        .gl-window::before {
          content: "";
          position: absolute;
          inset: -20%;
          background: conic-gradient(from 0deg, #ff3d8b, #ffc21a, #3dffa0, #3de0ff, #8a5cff, #ff3d8b);
          opacity: .10;
          filter: blur(28px);
          animation: gl-haze 9s linear infinite;
          pointer-events: none;
        }
        @keyframes gl-haze { to { transform: rotate(360deg); } }
        .gl-window::after {
          content: "";
          position: absolute;
          inset: 0;
          background: repeating-linear-gradient(to bottom, rgba(0,0,0,0) 0 2px, rgba(0,0,0,.28) 2px 3px);
          pointer-events: none;
        }
        @media (prefers-reduced-motion: reduce) {
          .gl-ring .gl-arc { animation-duration: 4s; }
          .gl-window::before { animation: none; }
        }
      `,
        }}
      />
      <div className="gl-orb" role="status" aria-label="Loading">
        <svg className="gl-ring" viewBox="0 0 100 100" aria-hidden="true">
          <defs>
            <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFC21A" />
              <stop offset="50%" stopColor="#FF3D8B" />
              <stop offset="100%" stopColor="#3DE0FF" />
            </linearGradient>
          </defs>
          <circle className="gl-track" cx="50" cy="50" r="48" />
          <circle className="gl-arc" cx="50" cy="50" r="48" />
        </svg>
        <div className="gl-window">
          <canvas ref={canvasRef} id="solid" aria-hidden="true"></canvas>
        </div>
      </div>
    </div>
  );
};
