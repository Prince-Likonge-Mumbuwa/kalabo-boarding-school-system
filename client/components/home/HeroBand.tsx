// The dashboard banner, as on Catalyst AI's Home, in Kalabo's colours: a small
// greeting, a big question with a blue-to-white "today?", four large line-icon
// shortcuts, a point that dips into the page and a round blue "+" button.
// Styles: .hero-band, .hero-tile, .hero-icon, .hero-notch and .fab in global.css.
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { IconPlus, type TablerIcon } from '@tabler/icons-react';

export interface HeroTile {
  to: string;
  icon: TablerIcon;
  label: string;
  sub: ReactNode;
}

export function HeroBand({ greeting, question, tiles, fab, aside }: {
  /** e.g. "Good morning, Muhau" */
  greeting: ReactNode;
  /** The words before "today?", e.g. "What are you teaching" */
  question: string;
  tiles: HeroTile[];
  /** The round "+" button. */
  fab?: { to?: string; onClick?: () => void; label: string };
  /** Top right on computers (e.g. the admin's live clock). */
  aside?: ReactNode;
}) {
  const fabClass = 'fab absolute bottom-0 right-5 isolate flex h-14 w-14 items-center justify-center rounded-full bg-blue-600 text-white shadow-[0_12px_26px_-8px_rgba(37,99,235,.85)] hover:bg-blue-500 sm:right-9';
  return (
    <section className="relative mb-12 rise sm:mb-14">
      <div className="hero-band rounded-3xl px-4 pb-9 pt-6 text-white shadow-[0_30px_60px_-34px_rgba(5,8,15,.95)] sm:px-9 sm:pb-12 sm:pt-9">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl"><div className="hero-dots" /><div className="hero-glow" /></div>
        <div className="relative">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-medium text-white/65">{greeting}</p>
              <h1 className="mt-1 text-[24px] font-bold leading-tight tracking-[-0.025em] sm:text-[32px]">
                {question} <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-blue-200 bg-clip-text text-transparent">today?</span>
              </h1>
            </div>
            {aside && <div className="hidden shrink-0 lg:block">{aside}</div>}
          </div>
          {/* Phones: four compact tiles (icon beside the words), two a row. */}
          <div className="stagger mt-5 grid grid-cols-2 gap-2 sm:mt-7 sm:grid-cols-4 sm:gap-4">
            {tiles.map((t) => (
              <Link key={t.to + t.label} to={t.to} className="hero-tile flex min-h-[64px] items-center gap-2.5 rounded-2xl px-3 py-3 text-left sm:flex-col sm:gap-0 sm:px-2 sm:py-6 sm:text-center">
                <t.icon size={46} stroke={1.5} className="hero-icon h-8 w-8 shrink-0 text-white drop-shadow-[0_6px_14px_rgba(59,130,246,.6)] sm:h-[46px] sm:w-[46px]" />
                <span className="flex min-w-0 flex-col sm:items-center">
                  <span className="text-[13px] font-semibold leading-tight sm:mt-3 sm:text-sm">{t.label}</span>
                  <span className="mt-0.5 truncate text-[11px] text-white/60 sm:text-xs">{t.sub}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
      {/* The point that dips into the page, lit from inside. */}
      <svg aria-hidden="true" className="hero-notch pointer-events-none absolute left-1/2 top-full -mt-px h-11 w-[220px] -translate-x-1/2 drop-shadow-[0_10px_14px_rgba(59,130,246,.45)]" viewBox="0 0 220 44">
        <defs>
          <linearGradient id="kalaboNotch" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1e3a8a" /><stop offset="100%" stopColor="#3b82f6" /></linearGradient>
        </defs>
        <path d="M0 0 C40 0 58 3 78 19 L100 37 Q110 45 120 37 L142 19 C162 3 180 0 220 0 Z" fill="url(#kalaboNotch)" />
      </svg>
      {fab && (fab.to
        ? <Link to={fab.to} aria-label={fab.label} title={fab.label} className={fabClass}><IconPlus size={26} stroke={2.4} /></Link>
        : <button type="button" onClick={fab.onClick} aria-label={fab.label} title={fab.label} className={fabClass}><IconPlus size={26} stroke={2.4} /></button>)}
    </section>
  );
}
