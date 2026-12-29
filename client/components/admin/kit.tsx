// @/components/admin/kit.tsx: the building blocks of the school admin pages
// (Teachers, Results, Classes, Attendance, Exams, Report cards…), so they all
// have the same headings, cards, buttons and filters.
//
// Buttons, labels, search box and choices are the superAdmin console's own
// (components/superadmin/kit.tsx): change them there and both change.
//
//   PageHead   the page's title, one line about it, and its buttons
//   StatCard   a number with its name; with onClick it works as a filter
//   Card, CardHead   a white card and its top line
//   Filters    the row with search and choices
//   PickList   a drop-down
//   table      class names for a table: <table className={table.table}> …
import type { ReactNode, SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { useEmbedded } from '@/components/workspace/embedded';
import { cn } from '@/lib/utils';

export { Btn, IconBtn, Tag, SearchBox, Segmented, Empty, Initials, plural, Panel as Card, PanelHead as CardHead } from '@/components/superadmin/kit';

/** The page itself. Inside a workspace (tabs on top) it adds the padding the frame does not. */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  const embedded = useEmbedded();
  return <div className={cn('mx-auto w-full max-w-[1360px] space-y-5 sm:space-y-6', embedded && 'px-3 py-5 sm:px-6 sm:py-6 lg:px-8', className)}>{children}</div>;
}

/** The title is left out inside a workspace, which has its own title above the tabs. */
export function PageHead({ title, about, children }: { title: string; about?: ReactNode; children?: ReactNode }) {
  const embedded = useEmbedded();
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 flex-1 basis-64">
        {!embedded && <h1 className="text-2xl font-bold tracking-[-0.02em] text-gray-900 sm:text-[28px]">{title}</h1>}
        {about && <div className={cn('max-w-3xl text-sm text-slate-600', !embedded && 'mt-1 sm:text-[15px]')}>{about}</div>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

const TONES = {
  blue: 'bg-blue-50 text-blue-700',
  green: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  red: 'bg-red-50 text-red-600',
  gray: 'bg-slate-100 text-slate-600',
} as const;
export type Tone = keyof typeof TONES;

/** Cards for StatCard: as many columns as fit. */
export function StatRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 xl:grid-flow-col xl:auto-cols-fr xl:grid-cols-none', className)}>{children}</div>;
}

export function StatCard({ label, value, hint, icon, tone = 'blue', active, onClick }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: Tone; active?: boolean; onClick?: () => void }) {
  const body = (
    <>
      {icon && <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10', TONES[tone])}>{icon}</span>}
      <span className="min-w-0">
        <span className="block text-xl font-bold leading-none tracking-tight tabular-nums text-gray-900 sm:text-2xl">{value}</span>
        <span className="mt-1.5 block text-[13px] font-medium leading-tight text-slate-600">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-slate-500">{hint}</span>}
      </span>
    </>
  );
  const cls = cn('flex items-center gap-3 rounded-2xl border bg-white p-3.5 text-left sm:p-4', active ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200');
  return onClick
    ? <button type="button" aria-pressed={!!active} onClick={onClick} className={cn(cls, 'transition', !active && 'hover:border-slate-300 hover:bg-slate-50/60')}>{body}</button>
    : <div className={cls}>{body}</div>;
}

/** Grey shapes while a page's data loads. */
export function PageSkeleton() {
  return (
    <div className="space-y-5 sm:space-y-6" aria-busy="true" aria-label="Loading">
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">{[0, 1, 2, 3].map(i => <div key={i} className="h-20 animate-pulse rounded-2xl bg-slate-200/60" />)}</div>
      <div className="h-96 animate-pulse rounded-2xl bg-slate-200/60" />
    </div>
  );
}

export function Filters({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">{children}</div>;
}

/** A drop-down. `label` is read out, and shown when `showLabel` is on. */
export function PickList({ label, showLabel, className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; showLabel?: boolean }) {
  return (
    <label className={cn('relative block min-w-0', className)}>
      {showLabel ? <span className="mb-1.5 block text-[13px] font-medium text-slate-700">{label}</span> : <span className="sr-only">{label}</span>}
      <select {...props} className="h-11 w-full cursor-pointer appearance-none truncate rounded-xl border border-slate-200 bg-white pl-3.5 pr-9 text-base font-medium text-slate-800 transition hover:border-slate-300 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:opacity-50 sm:text-sm">{children}</select>
      <ChevronDown size={16} aria-hidden className="pointer-events-none absolute bottom-[14px] right-3 text-slate-400" />
    </label>
  );
}

/** A thin bar, 0–100. */
export function Meter({ value, tone = 'blue', className }: { value: number; tone?: Tone; className?: string }) {
  const fill = { blue: 'bg-blue-600', green: 'bg-emerald-500', amber: 'bg-amber-500', red: 'bg-red-500', gray: 'bg-slate-400' }[tone];
  return <span className={cn('block h-2 overflow-hidden rounded-full bg-slate-100', className)}><span className={cn('block h-full rounded-full', fill)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></span>;
}

export const table = {
  wrap: 'overflow-x-auto border-t border-slate-100',
  table: 'w-full text-sm',
  head: 'bg-slate-50 text-left text-xs font-semibold text-slate-500',
  th: 'whitespace-nowrap px-4 py-3 font-semibold first:pl-4 last:pr-4 sm:first:pl-6 sm:last:pr-6',
  body: 'divide-y divide-slate-100',
  row: 'transition-colors hover:bg-slate-50/70',
  td: 'px-4 py-3 text-slate-700 first:pl-4 last:pr-4 sm:first:pl-6 sm:last:pr-6',
} as const;
