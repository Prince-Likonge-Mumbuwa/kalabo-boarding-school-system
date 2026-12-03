// @/components/sba/SbaScriptSamples.tsx — sample learner scripts of an SBA task.
//
// Under the marks table of SBA entry: the teacher scans the marked script of
// the learner with the highest, an average and the lowest mark of the task,
// exactly as for an assessment in the eFile. The scripts are saved to the
// eFile, section 11 (v) Scripts Samples, where they are listed and printed
// with the assessments' scripts.
//
// Scanning and storing is the eFile's (components/ai/ScanCapture.tsx, the AI
// server). Without the AI server or access to it this panel does not appear
// and SBA entry works as before. Names and suggestions: services/sbaScripts.ts.
import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, FolderOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ScanDialog, ScanThumb, type AssessmentChoice } from '@/components/ai/ScanCapture';
import { useAiSession } from '@/hooks/useAiSession';
import { aiConfigured, teacherAi } from '@/services/aiApi';
import { sbaScriptSuggestions, sbaScriptTitle, type SbaTaskRef, type TaskMark } from '@/services/sbaScripts';
import { SCRIPT_SLOTS, type EFileMeta, type EFileScan, type ScriptSlot } from '@/types/ai';

interface Props {
  task: SbaTaskRef;
  /** The marks the task is out of. */
  outOf: number;
  /** The learners' marks for this task, as entered on the page. */
  marks: TaskMark[];
}

export function SbaScriptSamples(props: Props) {
  // Nothing here unless the AI server is set up: SBA entry does not depend on it.
  if (!aiConfigured) return null;
  return <Samples {...props} />;
}

function Samples({ task, outOf, marks }: Props) {
  const session = useAiSession();
  const queryClient = useQueryClient();
  const allowed = session.data?.hasAccess === true;
  const meta = useQuery({ queryKey: ['efile-file'], queryFn: teacherAi.efileMeta, retry: false, enabled: allowed });
  const [adding, setAdding] = useState<ScriptSlot | null>(null);

  const title = sbaScriptTitle(task);
  const suggest = useMemo(() => sbaScriptSuggestions(marks, outOf), [marks, outOf]);
  const choice: AssessmentChoice = useMemo(() => ({ title, outOf: outOf || undefined, suggest }), [title, outOf, suggest]);

  if (!allowed) return null; // loading, not reachable, or no access to the AI tools: stay out of the way

  const scripts = (meta.data?.scans ?? []).filter((s) => s.section === 'scriptSamples' && s.title === title);
  const remove = async (s: EFileScan) => {
    if (!window.confirm(`Remove the ${SCRIPT_SLOTS.find((x) => x.slot === s.slot)?.label.toLowerCase() ?? ''} script of ${s.learner}?`)) return;
    try {
      await teacherAi.efileDeleteScan(s.id);
      queryClient.setQueryData<EFileMeta>(['efile-file'], (m) => (m ? { ...m, scans: m.scans.filter((x) => x.id !== s.id) } : m));
    } catch (err) {
      window.alert((err as Error).message);
    }
  };

  return (
    <section aria-label="Sample learner scripts" className="bg-white rounded-xl border border-gray-200 p-3 sm:p-4 mt-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-gray-900">Sample learner scripts</h2>
          <p className="text-xs text-gray-500">
            Task {task.taskNumber}, {task.formLabel}: scan the marked script of the learner with the highest, an average and the lowest mark.
            They are kept in your eFile under 11 (v) Scripts Samples.
          </p>
        </div>
        <Link to="/dashboard/teacher/ai/efile?section=scriptSamples" className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline">
          <FolderOpen size={13} /> Open in eFile
        </Link>
      </div>

      {meta.isError && <p role="alert" className="mt-2 text-xs text-red-700">Your saved scripts could not be loaded. You can still scan new ones.</p>}

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {SCRIPT_SLOTS.map(({ slot, label }) => {
          const s = scripts.find((x) => x.slot === slot);
          const hint = suggest[slot];
          return s ? (
            <div key={slot} className="flex gap-3 rounded-xl bg-gray-50 p-2.5 ring-1 ring-inset ring-gray-200">
              <ScanThumb id={s.id} page={1} alt={`${label}: ${s.learner}`} className="h-24 w-[4.5rem] shrink-0 rounded-md border border-gray-200 object-cover" />
              <div className="min-w-0 flex-1 text-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">{label}</p>
                <p className="mt-0.5 font-medium text-gray-900">{s.learner}</p>
                <p className="text-gray-600">{s.mark !== undefined ? `${s.mark}${s.outOf ? ` / ${s.outOf}` : ''} · ` : ''}{s.pages} page{s.pages === 1 ? '' : 's'}</p>
                <div className="mt-1 flex gap-1">
                  <button type="button" className="text-xs font-medium text-blue-700 hover:underline" onClick={() => setAdding(slot)}>Replace</button>
                  <span className="text-gray-300">·</span>
                  <button type="button" className="text-xs font-medium text-red-700 hover:underline" onClick={() => void remove(s)}>Remove</button>
                </div>
              </div>
            </div>
          ) : (
            <button key={slot} type="button" onClick={() => setAdding(slot)}
              className="flex flex-col items-start rounded-xl border border-dashed border-gray-300 p-2.5 text-left text-sm hover:border-blue-400 hover:bg-blue-50/40">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">{label}</span>
              <span className="mt-1 flex items-center gap-1.5 font-medium text-blue-700"><Camera size={14} /> Scan script</span>
              {hint && <span className="mt-1 text-xs text-gray-600">From the marks: {hint.learner} ({hint.mark}/{hint.outOf})</span>}
            </button>
          );
        })}
      </div>

      {adding && <ScanDialog kind="script" assessments={[choice]} initial={{ assessment: title, slot: adding }} onClose={() => setAdding(null)} />}
    </section>
  );
}
