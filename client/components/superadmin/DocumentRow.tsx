// superadmin/DocumentRow.tsx: one uploaded PDF. What it is, whether the AI can
// read it, and what can be done: open, correct its labels, index again, remove.
// A syllabus also shows its topics (approved, or waiting for you); a teaching
// module whether its activities were read and are in use.
import { useState } from 'react';
import { IconBook, IconBook2, IconChecklist, IconClipboardList, IconFileText, IconLoader2, IconPencil, IconRefresh, IconSchool, IconTemplate, IconTrash, type TablerIcon } from '@tabler/icons-react';
import { Field, Select } from '@/components/ai/ui';
import { superAdminApi } from '@/services/aiApi';
import { DOC_TYPES, DOC_TYPE_LABELS, describeLevels, type CurriculumDocument, type CurriculumMapSummary, type DocType, type TeachingModuleSummary } from '@/types/ai';
import { cn } from '@/lib/utils';
import { ask } from './feedback';
import { Btn, day, go, IconBtn, plural, Tag } from './kit';
import { LevelPicker, SubjectField } from './labels';
import { displayTitle, paperInfo } from './libraryNames';
import { T } from './theme';
import type { useOverviewAction } from './useOverviewAction';
import { moduleLevels, subjectOf } from './zambianSubjects';

/** The kinds of document: name, icon, and what the AI uses them for. */
export const KIND: Record<DocType, { one: string; many: string; icon: TablerIcon; about: string }> = {
  syllabus: { one: 'Syllabus', many: 'Syllabi', icon: IconBook2, about: 'The CDC syllabus. Its topics fill the teachers’ lists once you approve them.' },
  teachers_guide: { one: 'Teaching module', many: 'Teaching modules', icon: IconSchool, about: 'CDC modules and teacher’s guides: the activities in lesson plans and schemes.' },
  past_paper: { one: 'Past paper', many: 'Past papers', icon: IconClipboardList, about: 'ECZ papers and marking schemes: how questions are asked and marked.' },
  textbook: { one: 'Textbook', many: 'Textbooks', icon: IconBook, about: 'Textbooks and notes: the content of learner notes.' },
  template: { one: 'Official format', many: 'Official formats', icon: IconTemplate, about: 'A layout the school must follow.' },
  other: { one: 'Other', many: 'Other', icon: IconFileText, about: 'Anything else the AI may read.' },
};
/** Failed, or uploaded but never indexed: the AI cannot use it. */
export const needsAttention = (d: CurriculumDocument) => d.status === 'failed' || d.status === 'stored';

type Run = ReturnType<typeof useOverviewAction>['run'];
interface RowProps {
  d: CurriculumDocument; withSubject?: boolean; map?: CurriculumMapSummary | undefined; failure?: { message: string } | undefined; module?: TeachingModuleSummary | undefined; run: Run; busy: boolean;
}

export function DocumentRow({ d, withSubject, map, failure, module, run, busy }: RowProps) {
  const [editing, setEditing] = useState(false);
  const { icon: Icon } = KIND[d.docType];
  const levels = d.docType === 'teachers_guide' ? moduleLevels(d) : d.levels;
  const facts = [withSubject && d.subject, describeLevels(levels), d.docType === 'past_paper' && paperInfo(d.name)?.scheme && 'with marking scheme', d.pages && plural(d.pages, 'page'), `added ${day(d.uploadedAt)}`].filter(Boolean);
  const remove = async () => {
    if (await ask({ title: 'Remove this document?', text: `“${d.name}” is deleted and the AI can no longer use it.`, yes: 'Remove', danger: true })) void run(() => superAdminApi.deleteCurriculum(d.id), 'Document removed');
  };
  return (
    <li className="px-4 py-4 sm:px-6">
      <div className="flex items-start gap-4">
        <span className={cn('hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:flex', needsAttention(d) ? 'bg-red-50 text-red-600' : T.soft)}><Icon size={19} /></span>
        <div className="min-w-0 flex-1">
          <button type="button" title={`Open ${d.name}`} onClick={() => void run(() => superAdminApi.openCurriculum(d.id))} className={cn('block max-w-full text-left text-sm font-semibold leading-snug text-slate-900 [overflow-wrap:anywhere]', T.hoverText)}>{displayTitle(d.name, d.docType)}</button>
          <p className="mt-0.5 text-[13px] leading-snug text-slate-500">{facts.join(' · ')}</p>
          {d.status !== 'indexed' && (
            <p className="mt-2">
              {d.status === 'indexing' ? <Tag tone="amber"><IconLoader2 size={12} className="animate-spin" /> The AI is reading it</Tag> : <Tag tone="red">{d.status === 'failed' ? 'Could not be read' : 'Not read yet'}</Tag>}
              {d.error && <span className="ml-2 text-[13px] text-red-700">{d.error}</span>}
            </p>
          )}
          {d.docType === 'syllabus' && d.status === 'indexed' && <Topics d={d} map={map} failure={failure} run={run} busy={busy} />}
          {d.docType === 'teachers_guide' && d.status === 'indexed' && <Activities d={d} module={module} run={run} busy={busy} />}
        </div>
        <div className="-mr-2 flex shrink-0 items-center">
          {needsAttention(d) && <IconBtn label="Read it again" disabled={busy} onClick={() => void run(() => superAdminApi.reindexCurriculum(d.id), 'The AI is reading it again')}><IconRefresh size={18} /></IconBtn>}
          <IconBtn label="Correct subject, levels or kind" disabled={busy || d.status === 'indexing'} aria-expanded={editing} onClick={() => setEditing(!editing)}><IconPencil size={18} /></IconBtn>
          <IconBtn label="Remove" danger disabled={busy} onClick={() => void remove()}><IconTrash size={18} /></IconBtn>
        </div>
      </div>
      {editing && <EditLabels d={d} run={run} busy={busy} onClose={() => setEditing(false)} />}
    </li>
  );
}

/** The topics read from a syllabus: teachers pick from them once they are approved. */
function Topics({ d, map, failure, run, busy }: Pick<RowProps, 'd' | 'map' | 'failure' | 'run' | 'busy'>) {
  const line = 'mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-slate-500';
  if (!map)
    return (
      <div className={line}>
        <Tag tone={failure ? 'red' : 'gray'}>{failure ? 'Topics not read' : 'No topics yet'}</Tag>
        {failure && <span className="text-red-700">{failure.message}</span>}
        <Btn size="sm" disabled={busy} onClick={() => void run(() => superAdminApi.readSyllabusMap(d.id), 'Topics read. Check and approve them.')}><IconRefresh size={14} /> Read the topics</Btn>
      </div>
    );
  const subject = subjectOf(d.subject)?.name ?? d.subject;
  const open = () => go('curriculum', subject, 'topics', map.id);
  const toCheck = map.coverage ? map.coverage.missed + map.coverage.gaps : 0;
  return (
    <div className={line}>
      {map.status === 'approved' ? <Tag tone="green">Topics approved</Tag> : <Tag tone="amber">Topics to approve</Tag>}
      <span>{plural(map.topics, 'topic')}, {plural(map.competences, 'competence')}{toCheck ? `, ${toCheck} to check` : ''}</span>
      {map.status === 'approved'
        ? <button type="button" onClick={open} className={cn('font-semibold', T.link)}>View topics</button>
        : <Btn size="sm" tone="primary" onClick={open}><IconChecklist size={15} /> Check and approve</Btn>}
    </div>
  );
}

/** The activities read from a CDC teaching module: used by lesson plans while switched on. */
function Activities({ d, module: m, run, busy }: Pick<RowProps, 'd' | 'module' | 'run' | 'busy'>) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-2 text-[13px] text-slate-500">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {m ? (
          <>
            <Tag tone={m.active ? 'green' : 'gray'}>{m.active ? 'Activities in use' : 'Activities switched off'}</Tag>
            <span>{plural(m.topics.length, 'topic')}, {plural(m.activities, 'activity', 'activities')}</span>
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={cn('font-semibold', T.link)}>{open ? 'Hide' : 'View'}</button>
            <button type="button" disabled={busy} onClick={() => void run(() => superAdminApi.setModuleActive(m.id, !m.active), m.active ? 'Activities switched off' : 'Activities in use')} className={cn('font-semibold disabled:opacity-50', T.link)}>{m.active ? 'Switch off' : 'Switch on'}</button>
          </>
        ) : (
          <><Tag>Text only</Tag><span>The AI reads its text; no numbered activities were found.</span>
            <button type="button" disabled={busy} onClick={() => void run(() => superAdminApi.readTeachingModule(d.id))} className={cn('font-semibold disabled:opacity-50', T.link)}>Look again</button></>
        )}
      </div>
      {m && open && (
        <div className="mt-3 space-y-2.5 rounded-xl bg-slate-50 p-4">
          {m.topics.map((t) => (
            <div key={t.code}>
              <p className="font-semibold text-slate-800">{t.code} {t.name}{t.term ? <span className="ml-2 font-medium text-slate-500">Term {t.term}</span> : null}</p>
              {t.subTopics.map((s) => <p key={s.code} className="pl-5">{s.code} {s.name}, {plural(s.activities, 'activity', 'activities')}</p>)}
            </div>
          ))}
          {m.warnings.length > 0 && <ul className="list-disc space-y-0.5 pl-5 text-amber-800">{m.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
        </div>
      )}
    </div>
  );
}

function EditLabels({ d, run, busy, onClose }: { d: CurriculumDocument; run: Run; busy: boolean; onClose: () => void }) {
  const [subject, setSubject] = useState(d.subject);
  const [levels, setLevels] = useState<string[]>(d.levels);
  const [docType, setDocType] = useState<DocType>(d.docType);
  const save = async () => { if (await run(() => superAdminApi.relabelCurriculum(d.id, { subject: subject.trim(), levels, docType }), 'Changes saved')) onClose(); };
  return (
    <div className="mt-4 space-y-5 rounded-2xl bg-slate-50 p-4 sm:ml-14 sm:p-5">
      <p className="text-xs text-slate-500 [overflow-wrap:anywhere]">File: {d.name}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <SubjectField id={`subject-${d.id}`} value={subject} onChange={setSubject} />
        <Field label="Kind" htmlFor={`kind-${d.id}`}><Select id={`kind-${d.id}`} value={docType} onChange={(e) => setDocType(e.target.value as DocType)}>{DOC_TYPES.map((t) => <option key={t} value={t}>{DOC_TYPE_LABELS[t]}</option>)}</Select></Field>
      </div>
      <LevelPicker value={levels} onChange={setLevels} />
      <div className="flex justify-end gap-2"><Btn tone="ghost" onClick={onClose}>Cancel</Btn><Btn tone="primary" busy={busy} disabled={!subject.trim() || !levels.length} onClick={() => void save()}>Save</Btn></div>
    </div>
  );
}
