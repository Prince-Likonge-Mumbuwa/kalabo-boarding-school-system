// A ring chart with a gradient arc that draws itself and a number that counts
// up, as on Catalyst AI's Home, in Kalabo's blues. On phones three small rings
// sit side by side; from md up each is a full card. The arc's easing and the
// floating bubbles are in global.css (.ring-arc, .bubble). With "less motion"
// asked for, it simply appears full.
import { useEffect, useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

const TONES = {
  blue: ['#2563eb', '#60a5fa'],
  ink: ['#111827', '#3b82f6'],
  sky: ['#1d4ed8', '#38bdf8'],
} as const;

const lessMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function useCountUp(to: number, ms = 1100) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (lessMotion()) { setN(to); return; }
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return n;
}

export function RingStat({ value, max, tone = 'blue', center, suffix = '', label, hint, to, delay = 0, loading }: {
  /** How much of the ring is filled: value / max. */
  value: number;
  max: number;
  tone?: keyof typeof TONES;
  /** The big text in the middle; a number counts up. Defaults to the percentage. */
  center?: number | string;
  /** After a counted number, e.g. "%". */
  suffix?: string;
  label: string;
  hint?: ReactNode;
  to?: string;
  /** Milliseconds before the arc starts drawing, so rings draw one after another. */
  delay?: number;
  loading?: boolean;
}) {
  const id = useId().replace(/:/g, '');
  const size = 112, stroke = 12, r = (size - stroke) / 2, length = 2 * Math.PI * r;
  const share = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const [drawn, setDrawn] = useState(false);
  useEffect(() => { const t = setTimeout(() => setDrawn(true), 120 + delay); return () => clearTimeout(t); }, [delay]);
  const number = typeof center === 'number' ? center : center === undefined ? Math.round(share * 100) : 0;
  const counted = useCountUp(drawn && !loading ? number : 0);
  const [from, toColour] = TONES[tone];
  const text = loading ? '…' : typeof center === 'string' ? center : `${counted}${center === undefined ? '%' : suffix}`;

  const body = (
    <>
      <div className="relative h-[72px] w-[72px] shrink-0 md:h-[112px] md:w-[112px]">
        <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90" aria-hidden="true">
          <defs>
            <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={from} />
              <stop offset="100%" stopColor={toColour} />
            </linearGradient>
          </defs>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e8ecf3" strokeWidth={stroke} />
          <circle className="ring-arc" cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#g${id})`} strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={length} strokeDashoffset={drawn && !loading ? length * (1 - share) : length} style={{ transitionDelay: `${delay}ms` }} />
        </svg>
        <span aria-hidden="true" className="pointer-events-none absolute -left-1 top-3 hidden flex-col gap-1 md:flex">
          <span className="bubble block h-3 w-3 rounded-full opacity-80" style={{ background: from }} />
          <span className="bubble ml-2 block h-2 w-2 rounded-full opacity-70" style={{ background: toColour }} />
          <span className="bubble block h-1.5 w-1.5 rounded-full opacity-60" style={{ background: from }} />
        </span>
        <span className={`absolute inset-0 flex items-center justify-center font-bold tracking-tight text-gray-900 tabular-nums ${text.length > 4 ? 'text-xs md:text-base' : 'text-lg md:text-[22px]'}`}>
          {text}
        </span>
      </div>
      <div className="min-w-0 text-center md:text-left">
        <p className="text-[12px] font-semibold leading-snug text-gray-900 md:text-sm">{label}</p>
        {hint && <p className="mt-1 hidden text-xs leading-relaxed text-gray-500 md:block">{hint}</p>}
      </div>
    </>
  );
  const cls = 'lift flex flex-col items-center gap-2 rounded-2xl border border-gray-200 bg-white px-2 py-3.5 md:flex-row md:gap-5 md:p-5';
  return to ? <Link to={to} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}
