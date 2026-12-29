// superadmin/SubjectPage.tsx: one subject. Its syllabuses, teaching modules,
// past papers and other material, each under its own heading with an "Add"
// button that already knows the subject and the kind. A syllabus opens its
// topics here too (MapReview.tsx).
import { IconArrowLeft, IconPlus } from '@tabler/icons-react';
import type { CurriculumDocument, DocType, SuperAdminOverview } from '@/types/ai';
import { cn } from '@/lib/utils';
import { DocumentRow, KIND } from './DocumentRow';
import { Btn, ErrorNote, go, Panel, PanelHead, Tag } from './kit';
import { paperSortKey } from './libraryNames';
import { MapReview } from './MapReview';
import { T } from './theme';
import { useOverviewAction } from './useOverviewAction';
import type { SubjectCoverage } from './zambianSubjects';

const LABEL = { complete: 'Complete', partial: 'Partly filled', empty: 'No data' } as const;
/** Rows that stand for several subjects (elsewhere the other names are only spellings). */
const SHARED = ['ICT'];
const TONE = { complete: 'green', partial: 'amber', empty: 'gray' } as const;

export function SubjectPage({ row, data, reviewing, onAdd }: {
  row: SubjectCoverage; data: Pick<SuperAdminOverview, 'mapFailures' | 'modules'>; reviewing?: string | undefined; onAdd: (docType: DocType) => void;
}) {
  const { run, busy, error } = useOverviewAction();
  const map = row.maps.find((m) => m.id === reviewing);
  if (map) return <MapReview key={map.id} summary={map} onBack={() => go('curriculum', row.name)} />;

  const byName = (a: CurriculumDocument, b: CurriculumDocument) => a.name.localeCompare(b.name, undefined, { numeric: true });
  const parts: { type: DocType; docs: CurriculumDocument[] }[] = [
    { type: 'syllabus', docs: [...row.syllabi].sort(byName) },
    { type: 'teachers_guide', docs: [...row.modules].sort(byName) },
    { type: 'past_paper', docs: [...row.papers].sort((a, b) => paperSortKey(a.name).localeCompare(paperSortKey(b.name))) },
    { type: 'other', docs: [...row.others].sort(byName) },
  ];
  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <button type="button" onClick={() => go('curriculum')} className="mb-4 inline-flex h-9 items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"><IconArrowLeft size={16} /> All subjects</button>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className={cn('text-2xl font-bold tracking-[-0.02em] sm:text-[28px]', T.ink)}>{row.name}</h1>
          <Tag tone={TONE[row.state]}>{LABEL[row.state]}</Tag>
        </div>
        {SHARED.includes(row.name) && row.also && <p className="mt-1.5 text-sm text-slate-500">Teachers of {row.also.join(', ')} use this material too.</p>}
      </div>
      <ErrorNote>{error}</ErrorNote>
      {parts.map(({ type, docs }) => {
        const k = KIND[type];
        return (
          <Panel key={type} className="overflow-hidden">
            <PanelHead icon={<k.icon size={20} />} title={<>{type === 'other' ? 'Other material' : k.many}{docs.length > 0 && <span className="ml-2 font-medium text-slate-400">{docs.length}</span>}</>}
              hint={type === 'other' ? 'Textbooks, notes and official formats.' : k.about}
              right={<Btn tone={docs.length || type === 'other' ? 'plain' : 'primary'} onClick={() => onAdd(type === 'other' ? 'textbook' : type)}><IconPlus size={16} /> Add</Btn>} />
            {docs.length > 0 && (
              <ul className="divide-y divide-slate-100 border-t border-slate-100">
                {docs.map((d) => <DocumentRow key={d.id} d={d} map={row.maps.find((m) => m.documentId === d.id)} failure={data.mapFailures?.[d.id]} module={data.modules?.find((m) => m.documentId === d.id)} run={run} busy={busy} />)}
              </ul>
            )}
          </Panel>
        );
      })}
    </div>
  );
}
