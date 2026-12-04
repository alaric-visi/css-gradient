import { useMemo, useState } from 'react';
import { type GradientState } from '../../lib/gradient-lab/model';
import { worstContrast, type ContrastGrade } from '../../lib/gradient-lab/render';

const GRADE_STYLE: Record<ContrastGrade, string> = {
  AAA: 'bg-emerald-700 text-white',
  AA: 'bg-emerald-700 text-white',
  'AA Large': 'bg-amber-500 text-black',
  Fail: 'bg-red-600 text-white',
};

/** Worst-case WCAG contrast of text placed anywhere on the gradient. */
export function ContrastSection({ state }: { state: GradientState }) {
  const [custom, setCustom] = useState('#F5F5F5');
  const rows = useMemo(
    () => [
      {
        key: 'white',
        label: 'White text',
        colour: '#FFFFFF',
        result: worstContrast(state, '#FFFFFF'),
      },
      {
        key: 'black',
        label: 'Black text',
        colour: '#000000',
        result: worstContrast(state, '#000000'),
      },
      { key: 'custom', label: 'Your colour', colour: custom, result: worstContrast(state, custom) },
    ],
    [state, custom],
  );
  const best = rows[0].result.ratio >= rows[1].result.ratio ? 'white' : 'black';

  return (
    <div className="control-section">
      <span className="control-label">Text contrast</span>
      <ul className="space-y-1.5">
        {rows.map((row) => (
          <li key={row.key} className="flex items-center gap-2 text-xs">
            {row.key === 'custom' ? (
              <input
                type="color"
                aria-label="Custom text colour"
                value={custom.toLowerCase()}
                onChange={(e) => setCustom(e.target.value.toUpperCase())}
                className="h-11 w-11 shrink-0 cursor-pointer rounded-md border border-ink/20 bg-transparent md:h-7 md:w-7"
              />
            ) : (
              // A visual sample of the worst case (often deliberately unreadable), so it's drawn
              // as an image rather than text and hidden from assistive tech; the ratio is the content.
              <svg
                aria-hidden="true"
                viewBox="0 0 28 28"
                className="h-7 w-7 shrink-0 rounded-md border border-ink/20"
                style={{ background: row.result.colour }}
              >
                <text
                  x="14"
                  y="18.5"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill={row.colour}
                >
                  Aa
                </text>
              </svg>
            )}
            <span className="flex-1 text-ink/85">
              {row.label}
              {row.key === best && <span className="ml-1 text-ink/60">(best)</span>}
            </span>
            <span className="tabular-nums text-ink">{row.result.ratio.toFixed(1)}:1</span>
            <span
              className={`w-16 rounded px-1.5 py-0.5 text-center text-[10px] font-bold ${GRADE_STYLE[row.result.grade]}`}
            >
              {row.result.grade}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-[10px] text-ink/65">
        Measured at the lowest-contrast point on the gradient. AA needs 4.5:1 for body text, 3:1 for
        large text.
      </p>
    </div>
  );
}
