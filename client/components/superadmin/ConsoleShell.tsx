// superadmin/ConsoleShell.tsx: the frame of the console, laid out like the
// teacher app: the dark sidebar with grouped sections, the top bar, one
// scrolling page, and on phones a tab bar at the bottom with "More".
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { IconBooks, IconCalendarEvent, IconChartBar, IconChevronRight, IconDots, IconLayoutDashboard, IconLogout, IconMenu2, IconSparkles, IconUsers, IconWallet, IconX, type TablerIcon } from '@tabler/icons-react';
import { cn } from '@/lib/utils';
import { Feedback } from './feedback';
import { go, type Place, type SectionId } from './kit';
import { APP_NAME, AppMark, HAS_CALENDAR, T } from './theme';

interface Section { id: SectionId; label: string; icon: TablerIcon; title: string; about: string }
export const SECTIONS: Record<SectionId, Section> = {
  overview: { id: 'overview', label: 'Overview', icon: IconLayoutDashboard, title: 'Overview', about: '' },
  curriculum: { id: 'curriculum', label: 'Curriculum', icon: IconBooks, title: 'Curriculum', about: 'Every secondary subject, and whether the AI has its syllabus, teaching modules and past papers.' },
  teachers: { id: 'teachers', label: 'Teachers', icon: IconUsers, title: 'Teachers', about: 'Who may use the AI tools.' },
  usage: { id: 'usage', label: 'Usage', icon: IconChartBar, title: 'Usage', about: 'Which tools teachers use, and how much.' },
  tools: { id: 'tools', label: 'AI tools', icon: IconSparkles, title: 'AI tools', about: 'Switch tools on or off, and set how many documents a teacher can make in a day.' },
  calendar: { id: 'calendar', label: 'School calendar', icon: IconCalendarEvent, title: 'School calendar', about: 'When each term opens and closes. A term you have not changed follows the Ministry of Education calendar.' },
  finances: { id: 'finances', label: 'Finances', icon: IconWallet, title: 'Finances', about: 'Who has been granted access, and the fees and costs once you start recording them.' },
};
const GROUPS: { label: string; items: SectionId[] }[] = [
  { label: '', items: ['overview'] },
  { label: 'Content', items: ['curriculum'] },
  { label: 'People', items: ['teachers', 'usage'] },
  { label: 'Platform', items: HAS_CALENDAR ? ['tools', 'calendar', 'finances'] : ['tools', 'finances'] },
];
const TABS: SectionId[] = ['overview', 'curriculum', 'teachers', 'finances'];

export interface ShellProps {
  place: Place;
  /** A page inside the section is open (one subject): it has its own title. */
  inside: boolean;
  /** Counts that ask for attention, by section. */
  badges: Partial<Record<SectionId, number>>;
  system?: { writer: boolean; search: boolean } | undefined;
  /** Who is signed in (shown above "Sign out"). */
  who?: string | undefined;
  onSignOut: () => void;
  children: ReactNode;
}

function Light({ ok, children }: { ok: boolean; children: ReactNode }) {
  return <p className="flex items-center gap-2.5"><span className={cn('h-2 w-2 shrink-0 rounded-full', ok ? 'bg-emerald-400' : 'bg-red-400')} />{children}</p>;
}

function Sidebar({ place, badges, system, who, onSignOut, onPick }: Omit<ShellProps, 'children'> & { onPick?: () => void }) {
  return (
    <div className="side-dark flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 pb-5 pt-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white"><AppMark size={28} /></span>
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-bold tracking-tight text-white">{APP_NAME}</span>
          <span className="block text-xs text-white/55">SuperAdmin</span>
        </span>
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4" aria-label="Sections">
        {GROUPS.map((g) => (
          <div key={g.label || 'top'} className="space-y-1">
            {g.label && <p className="px-3.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/40">{g.label}</p>}
            {g.items.map((id) => {
              const s = SECTIONS[id];
              const on = place.section === id;
              return (
                <button key={id} type="button" aria-current={on ? 'page' : undefined} onClick={() => { go(id); onPick?.(); }}
                  className={cn('side-link group flex h-11 w-full items-center gap-3 rounded-lg px-3.5 text-sm font-medium transition-colors', on ? 'bg-white/10 text-white' : 'text-white/65 hover:bg-white/5 hover:text-white')}>
                  <s.icon size={19} stroke={on ? 2 : 1.7} className={cn('shrink-0 transition-transform duration-300 group-hover:scale-110', on ? T.accent : 'text-white/50 group-hover:text-white')} />
                  <span className="min-w-0 flex-1 truncate text-left">{s.label}</span>
                  {!!badges[id] && <span className={cn('min-w-5 rounded-full px-1.5 text-center text-[11px] font-bold leading-5 tabular-nums', T.badge)}>{badges[id]}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="space-y-3 p-3">
        {system && (
          <div className="space-y-2 rounded-xl bg-white/[.06] p-3.5 text-xs text-white/75 ring-1 ring-inset ring-white/10">
            <Light ok={system.writer}>AI writer {system.writer ? 'connected' : 'not set up'}</Light>
            <Light ok={system.search}>Curriculum search {system.search ? 'online' : 'offline'}</Light>
          </div>
        )}
        <div className="border-t border-white/10 pt-3">
          {who && <p className="truncate px-3.5 pb-1.5 text-xs text-white/50">{who}</p>}
          <button type="button" onClick={onSignOut} className="flex h-11 w-full items-center gap-3 rounded-lg px-3.5 text-sm font-medium text-white/65 transition hover:bg-white/5 hover:text-white"><IconLogout size={18} /> Sign out</button>
        </div>
      </div>
    </div>
  );
}

export function ConsoleShell(props: ShellProps) {
  const { place, inside, badges, children } = props;
  const [menu, setMenu] = useState(false);
  const scroll = useRef<HTMLDivElement>(null);
  // Changing a filter keeps the page where it is; opening another page starts at its top.
  const address = [place.section, ...(inside ? place.path : [])].join('/');
  const section = SECTIONS[place.section];
  useEffect(() => { scroll.current?.scrollTo({ top: 0 }); setMenu(false); }, [address]);

  const tab = 'relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 pb-1.5 pt-2 text-[11px] font-medium transition-colors';
  const onTab = TABS.includes(place.section);
  return (
    <div className="flex h-[100dvh] overflow-hidden bg-[#f4f6fa]">
      <Feedback />
      <aside className="hidden w-[264px] shrink-0 lg:block"><Sidebar {...props} /></aside>

      {menu && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-slate-900/50" onClick={() => setMenu(false)} />
          <div className="absolute inset-y-0 left-0 w-[284px] max-w-[85vw] shadow-2xl">
            <button type="button" onClick={() => setMenu(false)} aria-label="Close menu" className="absolute right-3 top-5 z-10 flex h-10 w-10 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"><IconX size={19} /></button>
            <Sidebar {...props} onPick={() => setMenu(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="top-bar relative flex h-14 shrink-0 items-center gap-3 px-4 text-white sm:px-6 lg:h-16">
          <button type="button" onClick={() => setMenu(true)} aria-label="Open menu" className="-ml-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white/85 hover:bg-white/10 lg:hidden"><IconMenu2 size={21} /></button>
          <p className="flex min-w-0 items-center gap-1.5 text-sm font-medium lg:text-[17px]">
            <button type="button" onClick={() => go('overview')} className="hidden text-white/60 hover:text-white sm:inline">SuperAdmin</button>
            <IconChevronRight size={14} className="hidden shrink-0 text-white/40 sm:inline" />
            {inside ? <button type="button" onClick={() => go(place.section)} className="shrink-0 text-white/60 hover:text-white">{section.label}</button> : <span className="truncate font-semibold">{section.label}</span>}
            {inside && <><IconChevronRight size={14} className="shrink-0 text-white/40" /><span className="truncate font-semibold">{place.path[0]}</span></>}
          </p>
          <span className="ml-auto hidden whitespace-nowrap text-xs text-white/70 md:inline">{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        </header>
        <div ref={scroll} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <main className="mx-auto w-full max-w-[1200px] px-4 pb-[calc(84px+env(safe-area-inset-bottom))] pt-5 sm:px-8 sm:pt-8 lg:pb-12">
            <div key={address} className="page-enter">
              {place.section === 'overview' || inside ? null : (
                <div className="mb-5 sm:mb-7">
                  <h1 className={cn('text-2xl font-bold tracking-[-0.02em] sm:text-[28px]', T.ink)}>{section.title}</h1>
                  <p className="mt-1.5 max-w-3xl text-sm text-slate-600 sm:text-[15px]">{section.about}</p>
                </div>
              )}
              {children}
            </div>
          </main>
        </div>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_-12px_rgba(11,34,84,.25)] backdrop-blur lg:hidden" aria-label="Main">
        <div className="mx-auto flex h-[60px] max-w-md">
          {TABS.map((id) => {
            const s = SECTIONS[id];
            const on = place.section === id;
            return (
              <button key={id} type="button" aria-current={on ? 'page' : undefined} onClick={() => go(id)} className={cn(tab, on ? T.ink : 'text-slate-500')}>
                {on && <span className={cn('absolute top-0 h-[3px] w-8 rounded-b-full', T.bar)} />}
                <span className="relative"><s.icon size={23} stroke={on ? 2.1 : 1.7} className={on ? T.accent : ''} />{!!badges[id] && <span className={cn('absolute -right-2.5 -top-1.5 min-w-4 rounded-full px-1 text-center text-[10px] font-bold leading-4', T.badge)}>{badges[id]}</span>}</span>
                <span className="max-w-full truncate px-1">{s.label}</span>
              </button>
            );
          })}
          <button type="button" onClick={() => setMenu(true)} aria-label="More sections" className={cn(tab, onTab ? 'text-slate-500' : T.ink)}>
            {!onTab && <span className={cn('absolute top-0 h-[3px] w-8 rounded-b-full', T.bar)} />}
            <IconDots size={23} stroke={onTab ? 1.7 : 2.1} className={onTab ? '' : T.accent} /><span>More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
