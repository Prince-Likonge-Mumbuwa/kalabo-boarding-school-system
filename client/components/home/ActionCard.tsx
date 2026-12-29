// A tool card, as Catalyst AI's "Create a document" cards: a tinted icon tile,
// a name and one line. Phones: a row with a chevron; larger screens: a card.
import { Link } from 'react-router-dom';
import { IconArrowRight, IconChevronRight, type TablerIcon } from '@tabler/icons-react';
import { cn } from '@/lib/utils';

/** Icon tile tints, all in Kalabo's blue family plus slate. */
export const ACTION_TONES = {
  blue: 'bg-blue-50 text-blue-600',
  sky: 'bg-sky-50 text-sky-600',
  indigo: 'bg-indigo-50 text-indigo-600',
  slate: 'bg-slate-100 text-slate-700',
  cyan: 'bg-cyan-50 text-cyan-700',
} as const;

export function ActionCard({ to, icon: Icon, title, description, tone = 'blue' }: {
  to: string;
  icon: TablerIcon;
  title: string;
  description: string;
  tone?: keyof typeof ACTION_TONES;
}) {
  return (
    <Link to={to} className="group flex h-full flex-row items-start gap-3.5 rounded-2xl border border-gray-200 bg-white p-3.5 text-left transition active:scale-[.99] hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-[0_12px_28px_-18px_rgba(17,24,39,0.35)] sm:flex-col sm:gap-0 sm:p-5">
      <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl max-sm:self-center', ACTION_TONES[tone])}><Icon size={22} stroke={1.8} /></span>
      <span className="min-w-0 max-sm:flex-1">
        <span className="block text-[15px] font-semibold text-gray-900 sm:mt-4">{title}</span>
        <span className="mt-0.5 block text-[13px] leading-snug text-gray-600 max-sm:line-clamp-2 sm:mt-1 sm:text-sm sm:leading-relaxed">{description}</span>
      </span>
      <IconChevronRight size={18} className="shrink-0 self-center text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-blue-600 sm:hidden" />
      <span className="mt-auto hidden items-center gap-1 pt-5 text-sm font-semibold text-gray-900 sm:inline-flex">
        Open <IconArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

/** The call-out card (as Catalyst's "Enter your timetable"): icon, words and one button. */
export function CalloutCard({ icon: Icon, title, children, action }: {
  icon: TablerIcon;
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="rise flex flex-col gap-4 overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 sm:flex-row sm:items-center sm:p-6">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><Icon size={24} stroke={1.8} /></span>
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold text-gray-900">{title}</h2>
        <div className="mt-1 text-sm text-gray-600">{children}</div>
      </div>
      {action}
    </section>
  );
}
