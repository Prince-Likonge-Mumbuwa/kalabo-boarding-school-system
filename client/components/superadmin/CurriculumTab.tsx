// superadmin/CurriculumTab.tsx (section "Curriculum"): every secondary subject
// taught in Zambia, one row each, with what the AI has for it:
//
//   Syllabus          for Forms 1–4 and for Grades 10–12
//   Teaching modules  for which forms
//   Past papers       how many, and from which years
//
// A gap is a dashed "Add" button in its own column, so the subjects without
// data stand out. The three cards on top count the gaps; tap one to see only
// those subjects. Opening a subject shows its documents (SubjectPage.tsx).
// "All documents" lists every upload in one searchable list.
//
// What counts as covered is worked out in zambianSubjects.ts.
import { useState } from 'react';
import { IconAlertTriangle, IconBook2, IconCheck, IconChevronRight, IconClipboardList, IconFiles, IconPlus, IconRefresh, IconSchool, IconUpload } from '@tabler/icons-react';
import { superAdminApi } from '@/services/aiApi';
import type { CurriculumDocument, CurriculumMapSummary, DocType, SuperAdminOverview } from '@/types/ai';
import { cn } from '@/lib/utils';
import { DocumentRow, KIND, needsAttention } from './DocumentRow';
import { ask } from './feedback';
import { Bar, Btn, Empty, ErrorNote, go, Panel, PanelHead, SearchBox, Segmented, Tag, type Place } from './kit';
import { displayTitle } from './libraryNames';
import { SubjectPage } from './SubjectPage';
import { T } from './theme';
import { UploadDialog, type UploadStart } from './UploadDialog';
import { useOverviewAction } from './useOverviewAction';
import { curriculumCoverage, NEEDS, type Need, type SubjectCoverage } from './zambianSubjects';

const NEED: Record<Need, { title: string; short: string; gap: string; icon: typeof IconBook2 }> = {
  syllabus: { title: 'Syllabus', short: 'Syllabi', gap: 'No syllabus', icon: IconBook2 },
  teachers_guide: { title: 'Teaching modules', short: 'Teaching modules', gap: 'No teaching modules', icon: IconSchool },
  past_paper: { title: 'Past papers', short: 'Past papers', gap: 'No past papers', icon: IconClipboardList },
};
const STATES = [
  { value: 'All subjects', of: () => true },
  { value: 'Complete', of: (r: SubjectCoverage) => r.state === 'complete' },
  { value: 'Partly filled', of: (r: SubjectCoverage) => r.state === 'partial' },
  { value: 'No data', of: (r: SubjectCoverage) => r.state === 'empty' },
] as const;
const ALL_DOCUMENTS = 'All documents';
/** The part of the address after #curriculum/ that is a filter, not a subject. */
const FILTERS: string[] = [...STATES.map((s) => s.value), ...NEEDS.map((n) => NEED[n].gap), ALL_DOCUMENTS];
/** Is one subject open (rather than the list)? */
export const subjectIsOpen = (place: Place) => place.section === 'curriculum' && !!place.path[0] && !FILTERS.includes(place.path[0]);

type Data = Pick<SuperAdminOverview, 'documents' | 'maps' | 'mapFailures' | 'modules'>;

export function CurriculumTab({ data, path }: { data: Data; path: string[] }) {
  const [adding, setAdding] = useState<UploadStart | null>(null);
  const rows = curriculumCoverage(data.documents, data.maps ?? []);
  const open = path[0] && !FILTERS.includes(path[0]) ? rows.find((r) => r.name === path[0]) : undefined;
  return (
    <>
      {open
        ? <SubjectPage row={open} data={data} reviewing={path[1] === 'topics' ? path[2] : undefined} onAdd={(docType) => setAdding({ subject: open.name, docType })} />
        : path[0] === ALL_DOCUMENTS
          ? <AllDocuments data={data} onAdd={() => setAdding({})} />
          : <SubjectList rows={rows} documents={data.documents.length} filter={FILTERS.includes(path[0] ?? '') ? path[0]! : 'All subjects'} onAdd={setAdding} />}
      {adding && <UploadDialog start={adding} onClose={() => setAdding(null)} />}
    </>
  );
}

// ── The list of subjects ────────────────────────────────────────────────────

const COLUMNS = 'lg:grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,1.1fr)_28px] lg:items-center lg:gap-5';

function SubjectList({ rows, documents, filter, onAdd }: { rows: SubjectCoverage[]; documents: number; filter: string; onAdd: (start: UploadStart) => void }) {
  const [search, setSearch] = useState('');
  const q = search.trim().toLowerCase();
  const gap = NEEDS.find((n) => NEED[n].gap === filter);
  const state = STATES.find((s) => s.value === filter);
  const shown = rows.filter((r) => (gap ? r.missing.includes(gap) : !state || state.of(r))
    && (!q || [r.name, ...(r.also ?? [])].some((n) => n.toLowerCase().includes(q))));
  const areas = [...new Set(shown.map((r) => r.area))];
  const show = (f: string) => go('curriculum', ...(f === 'All subjects' ? [] : [f]));

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* How many subjects have each thing; tap to see those that do not. */}
      <div className="stagger grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-4">
        {NEEDS.map((n) => {
          const have = rows.filter((r) => !r.missing.includes(n)).length;
          const on = gap === n;
          const { icon: Icon } = NEED[n];
          return (
            <button key={n} type="button" aria-pressed={on} onClick={() => show(on ? 'All subjects' : NEED[n].gap)}
              className={cn('rounded-2xl border p-4 text-left transition sm:p-5', on ? T.chosen : 'border-slate-200 bg-white hover:border-slate-300')}>
              <span className="flex items-center gap-3">
                <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', T.soft)}><Icon size={20} /></span>
                <span className="min-w-0 flex-1 text-sm font-semibold text-slate-900">{NEED[n].short}</span>
                <span className={cn('whitespace-nowrap text-2xl font-bold tabular-nums tracking-tight', T.ink)}>{have}<span className="text-sm font-medium text-slate-400"> of {rows.length}</span></span>
              </span>
              <Bar value={have} of={rows.length} className="mt-4" />
              <span className="mt-2.5 block text-[13px] text-slate-500">{rows.length === have ? 'Every subject has one' : on ? `Showing the ${rows.length - have} without` : `${rows.length - have} subjects without. Tap to see them.`}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <Segmented label="Show" value={gap ? '' : filter} onChange={show} options={STATES.map((s) => ({ value: s.value as string, label: s.value, count: rows.filter(s.of).length }))} />
        <SearchBox value={search} onChange={setSearch} placeholder="Find a subject" className="lg:ml-auto lg:w-56" />
        <div className="flex gap-2 max-sm:[&>button]:flex-1">
          <Btn className="h-11" onClick={() => go('curriculum', ALL_DOCUMENTS)}><IconFiles size={17} /> All documents <span className="font-medium text-slate-400">{documents}</span></Btn>
          <Btn tone="primary" className="h-11" onClick={() => onAdd({})}><IconUpload size={17} /> Upload</Btn>
        </div>
      </div>

      <Panel className="overflow-hidden">
        <div className={cn('hidden border-b border-slate-200 bg-slate-50 px-6 py-3 text-xs font-semibold text-slate-500', COLUMNS)}>
          <span>Subject</span><span>Syllabus</span><span>Teaching modules</span><span>Past papers</span><span />
        </div>
        {shown.length === 0 && <Empty icon={<IconCheck size={22} />} title={q ? 'No subject by that name' : 'None here'} action={<Btn onClick={() => { setSearch(''); show('All subjects'); }}>Show all subjects</Btn>} />}
        {areas.map((area) => (
          <section key={area} aria-label={area} className="border-t border-slate-200 first:border-t-0">
            <h2 className="px-4 pb-1.5 pt-4 text-[13px] font-semibold text-slate-400 sm:px-6">{area}</h2>
            <ul className="divide-y divide-slate-100">{shown.filter((r) => r.area === area).map((r) => <SubjectRow key={r.name} r={r} onAdd={onAdd} />)}</ul>
          </section>
        ))}
      </Panel>
    </div>
  );
}

/** A dashed button where something is missing. */
function Gap({ need, onAdd }: { need: Need; onAdd: () => void }) {
  return (
    <button type="button" onClick={onAdd} aria-label={`Add: ${NEED[need].title}`}
      className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-dashed border-slate-300 px-2.5 text-[13px] font-medium text-slate-400 transition hover:border-slate-500 hover:text-slate-800">
      <IconPlus size={14} /> Add
    </button>
  );
}

/** "Forms 1–4 ✓" or, faded, what is not covered. */
function Covers({ on, children }: { on: boolean; children: string }) {
  return (
    <span className={cn('inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-lg px-2 text-[13px] font-medium', on ? 'bg-emerald-50 text-emerald-700' : 'text-slate-400')} title={on ? undefined : `${children}: not uploaded`}>
      {on && <IconCheck size={14} stroke={2.6} />}{children}
    </span>
  );
}

function SubjectRow({ r, onAdd }: { r: SubjectCoverage; onAdd: (start: UploadStart) => void }) {
  const add = (docType: DocType) => () => onAdd({ subject: r.name, docType });
  const drafts = r.maps.filter((m) => m.status === 'draft').length;
  const problems = r.documents.filter(needsAttention).length;
  const years = r.paperYears;
  const papers = r.papers.filter((d) => d.status !== 'failed').length;
  const cell = 'flex min-w-0 flex-wrap items-center gap-1.5 max-lg:flex-col max-lg:flex-nowrap max-lg:items-start max-lg:gap-1';
  /** Phones: the column's name above its cell. */
  const name = (t: string) => <span className="text-xs text-slate-500 lg:hidden">{t}</span>;
  return (
    <li className={cn('group px-4 py-3.5 transition hover:bg-slate-50/70 sm:px-6 max-lg:grid max-lg:grid-cols-[1.15fr_1fr_1fr] max-lg:gap-x-3 max-lg:gap-y-2', COLUMNS)}>
      <button type="button" onClick={() => go('curriculum', r.name)} className="flex w-full min-w-0 items-center gap-3 text-left max-lg:col-span-3">
        <span aria-hidden className={cn('h-2.5 w-2.5 shrink-0 rounded-full', r.state === 'complete' ? 'bg-emerald-500' : r.state === 'partial' ? 'bg-amber-400' : 'border-2 border-slate-300')} />
        <span className="min-w-0 flex-1">
          <span className={cn('block text-[15px] font-semibold leading-snug [overflow-wrap:normal]', r.state === 'empty' ? 'text-slate-500' : 'text-slate-900')}>{r.name}</span>
          <span className="sr-only">{r.state === 'complete' ? 'Complete' : r.state === 'partial' ? 'Partly filled' : 'No data'}</span>
          {(drafts > 0 || problems > 0) && (
            <span className="mt-1 flex flex-wrap gap-1.5">
              {drafts > 0 && <Tag tone="amber">Topics to approve</Tag>}
              {problems > 0 && <Tag tone="red"><IconAlertTriangle size={12} /> {problems} not readable</Tag>}
            </span>
          )}
        </span>
        <IconChevronRight size={18} className="shrink-0 text-slate-300 lg:hidden" />
      </button>
      <div className={cell}>{name('Syllabus')}{r.missing.includes('syllabus') ? <Gap need="syllabus" onAdd={add('syllabus')} /> : <><Covers on={r.forms}>Forms 1–4</Covers><Covers on={r.grades}>Grades 10–12</Covers></>}</div>
      <div className={cell}>
        {name('Modules')}
        {r.missing.includes('teachers_guide') ? <Gap need="teachers_guide" onAdd={add('teachers_guide')} />
          : <span className="flex flex-wrap gap-1.5 max-lg:gap-0.5">{[1, 2, 3, 4].map((f) => {
            const on = r.moduleForms.includes(f);
            return <span key={f} title={`Form ${f}: ${on ? 'uploaded' : 'not uploaded'}`} className={cn('flex h-7 w-8 max-lg:w-7 items-center justify-center rounded-lg text-[13px] font-semibold', on ? 'bg-emerald-50 text-emerald-700' : 'text-slate-400')}>F{f}</span>;
          })}</span>}
      </div>
      <div className={cell}>
        {name('Past papers')}
        {r.missing.includes('past_paper') ? <Gap need="past_paper" onAdd={add('past_paper')} />
          : <><Covers on>{`${papers} ${papers === 1 ? 'paper' : 'papers'}`}</Covers>{years.length > 0 && <span className="whitespace-nowrap text-[13px] tabular-nums text-slate-500">{years.length > 1 ? `${years[0]}–${years[years.length - 1]}` : years[0]}</span>}</>}
      </div>
      <button type="button" aria-label={`Open ${r.name}`} onClick={() => go('curriculum', r.name)} className="hidden h-8 w-7 items-center justify-center text-slate-300 transition group-hover:text-slate-600 lg:flex"><IconChevronRight size={18} /></button>
    </li>
  );
}

// ── Every document in one list ──────────────────────────────────────────────

function AllDocuments({ data, onAdd }: { data: Data; onAdd: () => void }) {
  const { run, busy, error } = useOverviewAction();
  const [search, setSearch] = useState('');
  const [kind, setKind] = useState<DocType | 'all' | 'attention'>('all');
  const docs = data.documents;
  const of = (k: typeof kind) => (d: CurriculumDocument) => k === 'all' || (k === 'attention' ? needsAttention(d) : d.docType === k);
  const q = search.trim().toLowerCase();
  const shown = docs
    .filter((d) => of(kind)(d) && (!q || `${d.name} ${displayTitle(d.name, d.docType)} ${d.subject} ${d.levels.join(' ')}`.toLowerCase().includes(q)))
    .sort((a, b) => a.subject.localeCompare(b.subject) || a.docType.localeCompare(b.docType) || a.name.localeCompare(b.name));
  const kinds = (Object.keys(KIND) as DocType[]).filter((k) => docs.some((d) => d.docType === k));
  const problems = docs.filter(needsAttention).length;
  const reindex = async () => {
    if (await ask({ title: `Index all ${docs.length} documents again?`, text: 'This is needed only after changing the search model. It takes a while and uses AI credit.', yes: 'Index again' })) void run(() => superAdminApi.reindexAll(), 'The AI is reading every document again');
  };
  const maps: CurriculumMapSummary[] = data.maps ?? [];
  return (
    <div className="space-y-5 sm:space-y-6">
      <ErrorNote>{error}</ErrorNote>
      <Panel className="overflow-hidden">
        <PanelHead title="All documents" hint="Everything the AI can read, by subject."
          right={<><Btn onClick={() => go('curriculum')}>By subject</Btn>{docs.length > 0 && <Btn disabled={busy} onClick={() => void reindex()}><IconRefresh size={16} /> Index all again</Btn>}<Btn tone="primary" onClick={onAdd}><IconUpload size={16} /> Upload</Btn></>} />
        <div className="flex flex-col gap-3 px-4 pb-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <Segmented label="Kind" value={kind} onChange={(k) => setKind(k as typeof kind)} options={[
            { value: 'all', label: 'All', count: docs.length },
            ...kinds.map((k) => ({ value: k, label: KIND[k].many, count: docs.filter((d) => d.docType === k).length })),
            ...(problems ? [{ value: 'attention' as const, label: 'Not readable', count: problems }] : []),
          ]} />
          <SearchBox value={search} onChange={setSearch} placeholder="Name, subject, form or year" className="lg:w-72" />
        </div>
        {shown.length === 0
          ? <div className="border-t border-slate-100"><Empty icon={<IconFiles size={22} />} title={docs.length ? 'No matching documents' : 'Nothing uploaded yet'} /></div>
          : <ul className="divide-y divide-slate-100 border-t border-slate-100">{shown.map((d) => (
            <DocumentRow key={d.id} d={d} withSubject map={maps.find((m) => m.documentId === d.id)} failure={data.mapFailures?.[d.id]} module={data.modules?.find((m) => m.documentId === d.id)} run={run} busy={busy} />))}</ul>}
      </Panel>
    </div>
  );
}
