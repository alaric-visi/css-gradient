/**
 * An original, code-drawn mountain landscape in greys, used instead of stock photos so the
 * showcase works offline and the gradient effects (overlay, duotone, mask) read clearly.
 */
function ridge(seed: number, base: number, amp: number, width = 1200, height = 675) {
  const points: string[] = [];
  for (let x = 0; x <= width; x += 12) {
    const y =
      base -
      amp *
        (0.55 * Math.sin(x / 140 + seed) +
          0.3 * Math.sin(x / 63 + seed * 2.1) +
          0.15 * Math.sin(x / 23 + seed * 3.7));
    points.push(`${x},${y.toFixed(1)}`);
  }
  return `M0,${height} L${points.join(' L')} L${width},${height} Z`;
}

const RIDGES = [
  { d: ridge(1.2, 330, 70), fill: '#B9BEC6' },
  { d: ridge(4.1, 400, 60), fill: '#8D939C' },
  { d: ridge(2.7, 470, 55), fill: '#5F6570' },
  { d: ridge(6.3, 545, 40), fill: '#3A3F48' },
  { d: ridge(3.3, 610, 25), fill: '#22262D' },
];

export function Landscape({ className = '', title }: { className?: string; title: string }) {
  return (
    <svg
      viewBox="0 0 1200 675"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      role="img"
    >
      <title>{title}</title>
      <defs>
        <linearGradient id="landscape-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F4F5F7" />
          <stop offset="1" stopColor="#D5D9DF" />
        </linearGradient>
      </defs>
      <rect width="1200" height="675" fill="url(#landscape-sky)" />
      <circle cx="720" cy="190" r="62" fill="#FFFFFF" opacity="0.9" />
      {RIDGES.map((r, i) => (
        <path key={i} d={r.d} fill={r.fill} />
      ))}
    </svg>
  );
}
