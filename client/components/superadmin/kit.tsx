// superadmin/kit.tsx: the console's building blocks, so every section has the
// same cards, buttons, labels and spacing. Colours come from theme.tsx.
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { IconAlertTriangle, IconLoader2, IconSearch, IconX } from '@tabler/icons-react';
import { cn } from '@/lib/utils';
import { T } from './theme';

/** A white card. */
export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn('rounded-2xl border border-slate-200 bg-white', className)}>{children}</section>;
}

/** The top of a card: title, one short line, and what you can do on the right. */
export function PanelHead({ title, hint, right, icon }: { title: ReactNode; hint?: ReactNode; right?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-6 sm:py-5">
      {icon && <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', T.soft)}>{icon}</span>}
      <div className="min-w-0 flex-1 basis-32">
        <h2 className="text-[15px] font-semibold leading-snug text-slate-900">{title}</h2>
        {hint && <p className="mt-0.5 text-[13px] leading-snug text-slate-500">{hint}</p>}
      </div>
      {right && <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 max-sm:has-[input]:w-full">{right}</div>}
    </div>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'primary' | 'plain' | 'ghost' | 'danger'; size?: 'sm' | 'md'; busy?: boolean };
export function Btn({ tone = 'plain', size = 'md', busy, className, children, disabled, ...props }: BtnProps) {
  return (
    <button type="button" disabled={disabled || busy} {...props}
      className={cn('inline-flex shrink-0 select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'h-9 px-3 text-[13px]' : 'h-10 px-4 text-sm',
        tone === 'primary' && T.primary,
        tone === 'plain' && 'border border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50',
        tone === 'ghost' && 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
        tone === 'danger' && 'bg-red-600 text-white hover:bg-red-700',
        className)}>
      {busy && <IconLoader2 size={16} className="animate-spin" />}{children}
    </button>
  );
}

/** A square button with only an icon; `label` is read out and shown on hover. */
export function IconBtn({ label, danger, className, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; danger?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} {...props}
      className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 disabled:opacity-40', danger ? 'hover:text-red-600' : T.hoverText, className)}>
      {children}
    </button>
  );
}

const TAGS = {
  gray: 'bg-slate-100 text-slate-600',
  green: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-800',
  red: 'bg-red-50 text-red-700',
} as const;
/** A small status word. */
export function Tag({ tone = 'gray', children, className }: { tone?: keyof typeof TAGS; children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', TAGS[tone], className)}>{children}</span>;
}

/** A number with its name. */
export function Stat({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      {icon && <span className={cn('hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl sm:flex', T.soft)}>{icon}</span>}
      <div className="min-w-0">
        <p className={cn('text-2xl font-bold leading-none tracking-tight tabular-nums', T.ink)}>{value}</p>
        <p className="mt-1.5 text-[13px] font-medium leading-snug text-slate-600">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}

/** One choice out of a few, with counts (filters and tabs). Scrolls sideways on phones. */
export function Segmented<V extends string>({ label, value, onChange, options }: { label: string; value: V; onChange: (v: V) => void; options: { value: V; label: string; count?: number }[] }) {
  return (
    <div role="group" aria-label={label} className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={cn('flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[13px] font-semibold transition', value === o.value ? cn('bg-white shadow-sm', T.ink) : 'text-slate-500 hover:text-slate-800')}>
          {o.label}{o.count !== undefined && <span className={cn('tabular-nums', value === o.value ? 'opacity-60' : 'opacity-70')}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <div className={cn('relative min-w-0', className)}>
      <IconSearch size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
      <input type="search" aria-label={placeholder} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-9 text-base text-slate-900 transition placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-4 focus:ring-slate-200/60 sm:text-sm [&::-webkit-search-cancel-button]:hidden" />
      {value && <button type="button" aria-label="Clear the search" onClick={() => onChange('')} className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:text-slate-700"><IconX size={15} /></button>}
    </div>
  );
}

/** A thin progress bar. `of` 0 draws it empty. */
export function Bar({ value, of, className }: { value: number; of: number; className?: string }) {
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-slate-100', className)}>
      <div className={cn('h-full rounded-full transition-[width] duration-700', T.bar)} style={{ width: `${of > 0 && value > 0 ? Math.max(3, Math.min(100, (value / of) * 100)) : 0}%` }} />
    </div>
  );
}

export function Empty({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className={cn('mb-4 flex h-12 w-12 items-center justify-center rounded-2xl', T.soft)}>{icon}</span>
      <h3 className="text-[15px] font-semibold text-slate-900">{title}</h3>
      {children && <p className="mt-1.5 max-w-sm text-sm text-slate-500">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** What went wrong. It scrolls itself into view, so an error is never missed further up the page. */
export function ErrorNote({ children }: { children: ReactNode }) {
  const note = useRef<HTMLParagraphElement>(null);
  const shown = !!children;
  useEffect(() => { if (shown) note.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [shown]);
  if (!children) return null;
  return <p ref={note} role="alert" className="flex items-start gap-2.5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"><IconAlertTriangle size={17} className="mt-0.5 shrink-0" /><span className="min-w-0">{children}</span></p>;
}

/** A teacher's first letters in a circle. */
export function Initials({ name }: { name: string }) {
  const letters = name.trim().split(/\s+/).map((p) => p[0] ?? '').slice(0, 2).join('').toUpperCase() || '?';
  return <span aria-hidden className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold', T.soft)}>{letters}</span>;
}

export const day = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

// ── Where you are in the console: the part of the address after "#" ─────────

export const SECTION_IDS = ['overview', 'curriculum', 'teachers', 'usage', 'tools', 'calendar', 'finances'] as const;
export type SectionId = (typeof SECTION_IDS)[number];
/** Addresses from the old console still open the right section. */
const OLD_NAMES: Record<string, SectionId> = { access: 'teachers', features: 'tools', syllabus: 'curriculum' };

export interface Place { section: SectionId; path: string[] }

function readPlace(): Place {
  const [first = '', ...rest] = (typeof window === 'undefined' ? '' : window.location.hash.replace(/^#/, '')).split('/');
  const section = (SECTION_IDS as readonly string[]).includes(first) ? (first as SectionId) : OLD_NAMES[first] ?? 'overview';
  return { section, path: rest.map((p) => { try { return decodeURIComponent(p); } catch { return p; } }) };
}

/** The open section and what is open inside it, e.g. #curriculum/Biology. Back and forward work. */
export function usePlace(): Place {
  const [place, setPlace] = useState<Place>({ section: 'overview', path: [] });
  useEffect(() => {
    const read = () => setPlace(readPlace());
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  return place;
}

/** Opens a place: go('curriculum', 'Biology'). */
export function go(section: SectionId, ...path: string[]) {
  window.location.hash = [section, ...path.map(encodeURIComponent)].join('/');
}
