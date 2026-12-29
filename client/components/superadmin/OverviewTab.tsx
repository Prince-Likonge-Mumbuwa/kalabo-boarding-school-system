// superadmin/OverviewTab.tsx: the start page. A banner with four shortcuts,
// how much of the curriculum is loaded, what needs doing (each line opens the
// place where it is done), and the teachers waiting for access.
import { IconArrowRight, IconBooks, IconChecklist, IconCircleCheck, IconClipboardList, IconFileAlert, IconServerOff, IconSparkles, IconUserCheck, IconUsers, IconWallet, type TablerIcon } from '@tabler/icons-react';
import { superAdminApi } from '@/services/aiApi';
import type { SuperAdminOverview } from '@/types/ai';
import { cn } from '@/lib/utils';
import { Btn, Empty, ErrorNote, go, Initials, Panel, PanelHead, plural } from './kit';
import { RING_TONES, RingStat, T } from './theme';
import { useOverviewAction } from './useOverviewAction';
import { curriculumCoverage, NEEDS, type Need } from './zambianSubjects';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};
const RINGS: Record<Need, string> = { syllabus: 'Subjects with a syllabus', teachers_guide: 'Subjects with teaching modules', past_paper: 'Subjects with past papers' };

interface ToDo { icon: TablerIcon; urgent?: boolean; title: string; text: string; open?: () => void }

function toDoList(data: SuperAdminOverview, rows: ReturnType<typeof curriculumCoverage>): ToDo[] {
  const list: ToDo[] = [];
  if (!data.system.nvidiaConfigured) list.push({ icon: IconServerOff, urgent: true, title: 'The AI writer is not set up', text: 'No AI key in ai-server/.env, so nothing can be generated.' });
  if (!data.system.chroma.ok) list.push({ icon: IconServerOff, urgent: true, title: 'Curriculum search is offline', text: data.system.chroma.error ?? 'Restart the AI server.' });
  const waiting = data.teachers.filter((t) => t.access === 'pending').length;
  if (waiting) list.push({ icon: IconUserCheck, title: `${plural(waiting, 'teacher')} waiting for access`, text: 'Grant access so they can use the AI tools.', open: () => go('teachers', 'Waiting') });
  const failed = data.documents.filter((d) => d.status === 'failed' || d.status === 'stored').length;
  if (failed) list.push({ icon: IconFileAlert, urgent: true, title: `${plural(failed, 'document')} the AI cannot read yet`, text: 'Open the list, see why, and index them again.', open: () => go('curriculum', 'All documents') });
  const drafts = (data.maps ?? []).filter((m) => m.status === 'draft');
  if (drafts.length) list.push({ icon: IconChecklist, title: `${plural(drafts.length, 'syllabus', 'syllabi')} to approve`, text: `${[...new Set(drafts.map((m) => m.subject))].slice(0, 3).join(', ')}: check the topics so teachers can pick them.`, open: () => { const r = rows.find((x) => x.maps.some((m) => m.id === drafts[0]!.id)); go('curriculum', ...(r ? [r.name] : [])); } });
  const empty = rows.filter((r) => r.state === 'empty').length;
  if (empty) list.push({ icon: IconBooks, title: `${plural(empty, 'subject')} with nothing uploaded`, text: 'Teachers of these subjects cannot generate anything.', open: () => go('curriculum', 'No data') });
  const partial = rows.filter((r) => r.state === 'partial').length;
  if (partial) list.push({ icon: IconClipboardList, title: `${plural(partial, 'subject')} partly filled`, text: 'They have some material, but a syllabus, modules or past papers are missing.', open: () => go('curriculum', 'Partly filled') });
  return list;
}

export function OverviewTab({ data }: { data: SuperAdminOverview }) {
  const { run, busy, error } = useOverviewAction();
  const rows = curriculumCoverage(data.documents, data.maps ?? []);
  const todo = toDoList(data, rows);
  const waiting = data.teachers.filter((t) => t.access === 'pending');
  const granted = data.teachers.filter((t) => t.access === 'granted').length;
  const tools = Object.values(data.settings.features);
  const toolsOn = tools.filter((f) => f.enabled).length;
  const tiles = [
    { open: () => go('curriculum'), icon: IconBooks, label: 'Curriculum', sub: `${rows.filter((r) => r.state !== 'empty').length} of ${rows.length} subjects` },
    { open: () => go('teachers'), icon: IconUsers, label: 'Teachers', sub: `${granted} with access` },
    { open: () => go('tools'), icon: IconSparkles, label: 'AI tools', sub: `${toolsOn} of ${tools.length} on` },
    { open: () => go('finances'), icon: IconWallet, label: 'Finances', sub: data.finance?.recording ? 'Fees and costs' : `${plural(granted, 'grant')} on record` },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      <section className="hero-band relative overflow-hidden rounded-3xl px-4 pb-6 pt-6 text-white shadow-[0_30px_60px_-34px_rgba(6,20,51,.9)] sm:px-9 sm:pb-8 sm:pt-9">
        <div aria-hidden className="pointer-events-none absolute inset-0"><div className="hero-dots" /><div className="hero-glow" /></div>
        <div className="relative">
          <p className="text-sm font-medium text-white/65">{greeting()}</p>
          <h1 className="mt-1 text-[24px] font-bold leading-tight tracking-[-0.025em] text-white sm:text-[32px]">What needs you <span className={T.headline}>today?</span></h1>
          <div className="stagger mt-5 grid grid-cols-2 gap-2 sm:mt-7 sm:grid-cols-4 sm:gap-4">
            {tiles.map((t) => (
              <button key={t.label} type="button" onClick={t.open} className="hero-tile flex min-h-[64px] items-center gap-2.5 rounded-2xl px-3 py-3 text-left sm:flex-col sm:gap-0 sm:px-2 sm:py-6 sm:text-center">
                <t.icon size={46} stroke={1.5} className="hero-icon h-8 w-8 shrink-0 text-white sm:h-[46px] sm:w-[46px]" />
                <span className="flex min-w-0 flex-col sm:items-center">
                  <span className="text-[13px] font-semibold leading-tight sm:mt-3 sm:text-sm">{t.label}</span>
                  <span className="mt-0.5 text-[11px] leading-tight text-white/60 sm:text-xs">{t.sub}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Curriculum loaded" className="stagger grid grid-cols-3 gap-2.5 sm:gap-4">
        {NEEDS.map((n, i) => {
          const have = rows.filter((r) => !r.missing.includes(n)).length;
          return <RingStat key={n} tone={RING_TONES[i]} value={have} max={rows.length} center={have} label={RINGS[n]} hint={`${rows.length - have} of ${rows.length} still missing`} delay={i * 150} />;
        })}
      </section>

      <ErrorNote>{error}</ErrorNote>
      <div className="grid items-start gap-5 sm:gap-6 lg:grid-cols-[1.35fr_1fr]">
        <Panel className="overflow-hidden">
          <PanelHead title="To do" hint={todo.length ? 'Tap a line to open it.' : undefined} />
          {todo.length === 0 ? (
            <Empty icon={<IconCircleCheck size={22} />} title="Nothing waiting">Everything is in order.</Empty>
          ) : (
            <ul className="divide-y divide-slate-100 border-t border-slate-100">
              {todo.map((t) => {
                const line = (
                  <>
                    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', t.urgent ? 'bg-red-50 text-red-600' : T.soft)}><t.icon size={19} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-slate-900">{t.title}</span>
                      <span className="mt-0.5 block text-[13px] leading-snug text-slate-500">{t.text}</span>
                    </span>
                    {t.open && <IconArrowRight size={17} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-600" />}
                  </>
                );
                const cls = 'group flex w-full items-center gap-4 px-4 py-3.5 text-left sm:px-6';
                return <li key={t.title}>{t.open ? <button type="button" onClick={t.open} className={cn(cls, 'transition hover:bg-slate-50')}>{line}</button> : <div className={cls}>{line}</div>}</li>;
              })}
            </ul>
          )}
        </Panel>

        <Panel className="overflow-hidden">
          <PanelHead title="Waiting for access" right={waiting.length > 0 && <Btn size="sm" tone="ghost" onClick={() => go('teachers')}>All teachers</Btn>} />
          {waiting.length === 0 ? (
            <Empty icon={<IconUserCheck size={22} />} title="No one is waiting">New teachers appear here the first time they open the AI tools.</Empty>
          ) : (
            <ul className="divide-y divide-slate-100 border-t border-slate-100">
              {waiting.slice(0, 5).map((t) => (
                <li key={t.uid} className="flex items-center gap-3 px-4 py-3 sm:px-6">
                  <Initials name={t.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-slate-900">{t.name}</span>
                    <span className="block truncate text-xs text-slate-500">{t.email}</span>
                  </span>
                  {/* While fees are recorded, Teachers asks whether a term or a month was paid. */}
                  {data.finance?.recording
                    ? <Btn size="sm" onClick={() => go('teachers', 'Waiting')}>Open</Btn>
                    : <Btn size="sm" tone="primary" disabled={busy} onClick={() => void run(() => superAdminApi.setAccess(t.uid, 'granted'), `${t.name} now has access`)}>Grant</Btn>}
                </li>
              ))}
              {waiting.length > 5 && <li><button type="button" onClick={() => go('teachers', 'Waiting')} className={cn('w-full px-6 py-3 text-center text-[13px] font-semibold', T.link)}>{waiting.length - 5} more</button></li>}
            </ul>
          )}
        </Panel>
      </div>
      {!data.system.nvidiaConfigured || !data.system.chroma.ok ? null : (
        <p className="text-center text-xs text-slate-400">Writing with {data.system.chatModel} · searching with {data.system.embeddingModel}</p>
      )}
    </div>
  );
}
