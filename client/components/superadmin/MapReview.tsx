// superadmin/MapReview.tsx: the topics read from one syllabus, to check and approve.
//
//   1. a PDF uploaded as a syllabus is read on the AI server (SyllabusParser.ts);
//   2. its topics, sub-topics and specific competences arrive as a draft: check
//      them here and correct any wording;
//   3. Approve. Only approved topics reach teachers: they fill the topic lists
//      in every tool, and the AI copies their exact words.
import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { IconAlertTriangle, IconArrowBackUp, IconArrowLeft, IconChevronDown, IconCircleCheck, IconDeviceFloppy, IconRefresh, IconTrash } from '@tabler/icons-react';
import { Skeleton, TextArea, TextInput } from '@/components/ai/ui';
import { superAdminApi } from '@/services/aiApi';
import type { CurriculumMapSummary, MapTopic } from '@/types/ai';
import { cn } from '@/lib/utils';
import { ask } from './feedback';
import { Btn, ErrorNote, IconBtn, Panel, Segmented, Tag } from './kit';
import { T } from './theme';
import { useOverviewAction } from './useOverviewAction';

/** Lines of a text box ↔ a list (empty lines dropped). */
const toLines = (list: string[]) => list.join('\n');
const fromLines = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean);

export function MapReview({ summary, onBack }: { summary: CurriculumMapSummary; onBack: () => void }) {
  const queryClient = useQueryClient();
  const key = ['superadmin-map', summary.id];
  const { data: map, isLoading, error: loadError } = useQuery({ queryKey: key, queryFn: () => superAdminApi.getMap(summary.id) });
  const { run, busy, error } = useOverviewAction();
  const [topics, setTopics] = useState<MapTopic[] | null>(null);
  const [form, setForm] = useState<number | null>(null);

  useEffect(() => { if (map) setTopics(structuredClone(map.topics)); }, [map]);
  const forms = useMemo(() => [...new Set((topics ?? []).map((t) => t.form))].sort((a, b) => a - b), [topics]);
  useEffect(() => { if (form === null && forms.length) setForm(forms[0]); }, [forms, form]);

  const dirty = map && topics ? JSON.stringify(map.topics) !== JSON.stringify(topics) : false;
  const edit = (change: (draft: MapTopic[]) => void) =>
    setTopics((current) => { if (!current) return current; const next = structuredClone(current); change(next); return next; });

  // Every change goes to the server and the fresh map replaces the one shown.
  const apply = async (action: () => Promise<unknown>, done?: string) => {
    const result = await run(action, done);
    if (result !== undefined) await queryClient.invalidateQueries({ queryKey: key });
    return result;
  };
  // Blank lines left in the text boxes are dropped before saving.
  const tidy = (list: MapTopic[]) => list.map((t) => ({
    ...t,
    subTopics: t.subTopics.map((s) => ({
      ...s,
      competences: s.competences.map((c) => ({ ...c, activities: fromLines(c.activities.join('\n')), standards: fromLines(c.standards.join('\n')) })),
    })),
  }));
  const save = () => apply(() => superAdminApi.saveMap(summary.id, tidy(topics!)), 'Topics saved');
  const approve = async (approved: boolean) => {
    if (approved && dirty && (await save()) === undefined) return;
    await apply(() => superAdminApi.approveMap(summary.id, approved), approved ? 'Approved. Teachers can now pick these topics.' : 'Taken back. Teachers no longer see these topics.');
  };
  const reread = async () => {
    if (!(await ask({ title: 'Read the syllabus again?', text: 'Your corrections are replaced, and the topics must be approved again.', yes: 'Read again', danger: true }))) return;
    void apply(() => superAdminApi.readSyllabusMap(summary.documentId), 'The syllabus was read again');
  };
  const remove = async () => {
    if (!(await ask({ title: `Delete the ${summary.subject} topics?`, text: 'Teachers can no longer pick them. The syllabus PDF stays, and its topics can be read again.', yes: 'Delete topics', danger: true }))) return;
    const deleted = await run(async () => { await superAdminApi.deleteMap(summary.id); return true; }, 'Topics deleted');
    if (deleted) onBack();
  };

  const leave = async () => {
    if (dirty && !(await ask({ title: 'Leave without saving?', text: 'Your corrections to these topics are lost.', yes: 'Leave', danger: true }))) return;
    onBack();
  };

  const approved = map?.status === 'approved';
  const shown = (topics ?? []).map((t, i) => ({ t, i })).filter(({ t }) => t.form === form);

  const level = (n: number) => (n > 6 ? `Grade ${n}` : `Form ${n}`); // 2013 syllabuses number topics by Grade
  const small = 'block text-[13px] font-semibold text-slate-600';
  const box = 'mt-1.5 text-sm font-normal';
  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <button type="button" onClick={() => void leave()} className="mb-4 inline-flex h-9 items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"><IconArrowLeft size={16} /> Back to {summary.subject}</button>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="min-w-0 flex-1 basis-60">
            <h1 className={cn('flex flex-wrap items-center gap-3 text-2xl font-bold tracking-[-0.02em]', T.ink)}>{summary.subject} topics <Tag tone={approved ? 'green' : 'amber'}>{approved ? 'Approved' : 'To approve'}</Tag>{dirty && <Tag>Not saved</Tag>}</h1>
            <p className="mt-1 truncate text-[13px] text-slate-500">{summary.documentName}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <IconBtn label="Read the PDF again" disabled={busy} onClick={() => void reread()}><IconRefresh size={18} /></IconBtn>
            <IconBtn label="Delete these topics" danger disabled={busy} onClick={() => void remove()}><IconTrash size={18} /></IconBtn>
            {approved && <Btn disabled={busy} onClick={() => void approve(false)}><IconArrowBackUp size={16} /> Take back</Btn>}
            {(dirty || approved) && <Btn tone={approved ? 'primary' : 'plain'} disabled={busy || !dirty} onClick={() => void save()}><IconDeviceFloppy size={16} /> Save</Btn>}
            {!approved && <Btn tone="primary" disabled={busy || !topics} onClick={() => void approve(true)}><IconCircleCheck size={17} /> {dirty ? 'Save and approve' : 'Approve'}</Btn>}
          </div>
        </div>
      </div>

      <ErrorNote>{error || (loadError as Error | null)?.message}</ErrorNote>
      {map && map.warnings.length > 0 && (
        <div className="rounded-2xl bg-amber-50 px-5 py-4 text-sm text-amber-900">
          <p className="flex items-center gap-2 font-semibold"><IconAlertTriangle size={17} /> Check these first</p>
          <ul className="mt-2 list-disc space-y-0.5 pl-6">{map.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        </div>
      )}

      {isLoading || !topics ? (
        !loadError && <Panel className="p-6"><Skeleton className="h-6 w-1/3" /><Skeleton className="mt-4 h-24 w-full" /></Panel>
      ) : (
        <>
          <Segmented label="Class" value={String(form)} onChange={(v) => setForm(Number(v))} options={forms.map((f) => ({ value: String(f), label: level(f), count: topics.filter((t) => t.form === f).length }))} />
          {shown.map(({ t, i }) => (
            <Panel key={t.code} className="overflow-hidden">
              <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3 sm:px-6">
                <span className={cn('shrink-0 text-sm font-bold tabular-nums', T.ink)}>{t.code}</span>
                <TextInput aria-label={`Topic ${t.code}`} value={t.name} onChange={(e) => edit((d) => { d[i]!.name = e.target.value; })} className="h-10 font-semibold" />
              </div>
              <div className="divide-y divide-slate-100">
                {t.subTopics.map((s, j) => (
                  <div key={s.code} className="space-y-2.5 px-4 py-4 sm:px-6">
                    <div className="flex items-center gap-3">
                      <span className="shrink-0 text-[13px] font-semibold tabular-nums text-slate-500">{s.code}</span>
                      <TextInput aria-label={`Sub-topic ${s.code}`} value={s.name} onChange={(e) => edit((d) => { d[i]!.subTopics[j]!.name = e.target.value; })} className="h-10" />
                    </div>
                    {s.competences.map((c, k) => (
                      <details key={c.code} className="group rounded-xl border border-slate-200 sm:ml-12">
                        <summary className="flex cursor-pointer list-none items-start gap-3 px-4 py-3 text-sm [&::-webkit-details-marker]:hidden">
                          <span className="mt-0.5 shrink-0 text-xs font-semibold tabular-nums text-slate-400">{c.code}</span>
                          <span className="min-w-0 flex-1 text-slate-800">{c.text || <em className="text-red-600">No text was read</em>}
                            <span className="mt-0.5 block text-xs text-slate-500">{c.activities.length} activities · {c.standards.length} standard{c.standards.length === 1 ? '' : 's'}{c.page ? ` · page ${c.page}` : ''}</span>
                          </span>
                          <IconChevronDown size={17} className="mt-0.5 shrink-0 text-slate-400 transition group-open:rotate-180" />
                        </summary>
                        <div className="space-y-4 border-t border-slate-100 px-4 py-4">
                          <label className={small}>Specific competence
                            <TextArea value={c.text} onChange={(e) => edit((d) => { d[i]!.subTopics[j]!.competences[k]!.text = e.target.value; })} className={cn(box, 'min-h-[4rem]')} />
                          </label>
                          <label className={small}>Learning activities, one per line
                            <TextArea value={toLines(c.activities)} onChange={(e) => edit((d) => { d[i]!.subTopics[j]!.competences[k]!.activities = e.target.value.split('\n'); })}
                              onBlur={(e) => edit((d) => { d[i]!.subTopics[j]!.competences[k]!.activities = fromLines(e.target.value); })} className={box} />
                          </label>
                          <label className={small}>Expected standards, one per line
                            <TextArea value={toLines(c.standards)} onChange={(e) => edit((d) => { d[i]!.subTopics[j]!.competences[k]!.standards = e.target.value.split('\n'); })}
                              onBlur={(e) => edit((d) => { d[i]!.subTopics[j]!.competences[k]!.standards = fromLines(e.target.value); })} className={cn(box, 'min-h-[4rem]')} />
                          </label>
                        </div>
                      </details>
                    ))}
                  </div>
                ))}
              </div>
            </Panel>
          ))}
        </>
      )}
    </div>
  );
}
